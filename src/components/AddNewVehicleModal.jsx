import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useCustomer } from '../context/CustomerContext';
import { linkNewVehicleToCustomer } from '../utils/api';
import { BMW_MODELS, getVariantsForModel } from '../data/bmwModelsVariants';
import { getModelsForBrand } from '../data/brandModels';
import {
  FaCar,
  FaPlusCircle,
  FaTimes,
  FaSpinner,
  FaCheckCircle,
  FaExclamationTriangle,
  FaSearch,
  FaChevronDown,
  FaUser,
  FaIdBadge,
  FaBuilding
} from 'react-icons/fa';

export const BRAND_MANUFACTURERS = [
  { id: 'BMW', label: 'BMW' },
  { id: 'Geely', label: 'Geely' },
  { id: 'MINI', label: 'MINI' },
  { id: 'Rolls-Royce', label: 'Rolls-Royce' },
  { id: 'BMW Motorrad', label: 'BMW Motorrad' },
  { id: 'Lotus', label: 'Lotus' },
  { id: 'Ineos', label: 'Ineos' },
  { id: 'Galaxy', label: 'Galaxy' },
  { id: 'Riddara', label: 'Riddara' },
  { id: 'Non-Franchise', label: 'Non-Franchise' }
];

const FUEL_TYPES = ['Petrol', 'Diesel', 'Hybrid', 'Electric', 'Plug-in Hybrid'];
const ODOMETER_TYPES = ['Kilometres', 'Miles'];

const INEOS_MODELS = [
  { chassisCode: 'G01D', modelName: 'Station Wagon', modelAsShown: 'Station Wagon (G01D) — SUV' },
  { chassisCode: 'G09D', modelName: 'Quartermaster', modelAsShown: 'Quartermaster (G09D) — Pick up' }
];

const INEOS_VARIANTS_BY_MODEL = {
  G01D: [
    { variantCode: 'G01C', variant: '1924 Edition' },
    { variantCode: 'G01DA', variant: 'Base Edition' },
    { variantCode: 'G01DB', variant: 'Trialmaster Edition' },
    { variantCode: 'G01DC', variant: 'Fieldmaster Edition' },
    { variantCode: 'G01DD', variant: 'Fieldmaster Black Edition' },
    { variantCode: 'G13C', variant: 'Arcane Works' },
    { variantCode: 'G13D', variant: 'Arcane Works' }
  ],
  G09D: [
    { variantCode: 'G09DA', variant: 'Base Edition' },
    { variantCode: 'G09DB', variant: 'Trialmaster Edition' },
    { variantCode: 'G09DC', variant: 'Fieldmaster Edition' },
    { variantCode: 'G09DD', variant: 'Fieldmaster Black Edition' }
  ]
};

const GEELY_MODELS = [
  { chassisCode: 'AZKARRA', modelName: 'AZKARRA', modelAsShown: 'AZKARRA — SUV' },
  { chassisCode: 'BINRAY', modelName: 'BINRAY', modelAsShown: 'BINRAY — Sedan' },
  { chassisCode: 'CITYRAY', modelName: 'CITYRAY', modelAsShown: 'CITYRAY — SUV' },
  { chassisCode: 'COOLRAY', modelName: 'COOLRAY', modelAsShown: 'COOLRAY — SUV' },
  { chassisCode: 'EMGRAND', modelName: 'EMGRAND', modelAsShown: 'EMGRAND — Sedan' },
  { chassisCode: 'EMGRAND L EM-i', modelName: 'EMGRAND L EM-i', modelAsShown: 'EMGRAND L EM-i — Sedan' },
  { chassisCode: 'EMGRAND L PHEV', modelName: 'EMGRAND L EM-i', modelAsShown: 'EMGRAND L EM-i (EMGRAND L PHEV) — Sedan' },
  { chassisCode: 'EX5', modelName: 'EX5', modelAsShown: 'EX5 — SUV' },
  { chassisCode: 'GALAXY', modelName: 'GALAXY', modelAsShown: 'GALAXY — Sedan' },
  { chassisCode: 'GEOMETRYC', modelName: 'GEOMETRY C', modelAsShown: 'GEOMETRY C (GEOMETRYC) — Hatchback' },
  { chassisCode: 'GX3 PRO', modelName: 'GX3 PRO', modelAsShown: 'GX3 PRO — SUV' },
  { chassisCode: 'MONJARO', modelName: 'MONJARO', modelAsShown: 'MONJARO — SUV' },
  { chassisCode: 'OKAVANGO', modelName: 'OKAVANGO', modelAsShown: 'OKAVANGO — SUV' },
  { chassisCode: 'PREFACE', modelName: 'PREFACE', modelAsShown: 'PREFACE — Sedan' },
  { chassisCode: 'STARRAY', modelName: 'STARRAY', modelAsShown: 'STARRAY — SUV' },
  { chassisCode: 'TUGELLA', modelName: 'TUGELLA', modelAsShown: 'TUGELLA — SUV' },
  { chassisCode: 'EMGRAND X7', modelName: 'EMGRAND X7', modelAsShown: 'EMGRAND X7 — SUV' },
  { chassisCode: 'GS', modelName: 'GS', modelAsShown: 'GS — Hatchback' },
  { chassisCode: 'OTHERS', modelName: 'OTHERS', modelAsShown: 'OTHERS' },
  { chassisCode: 'RADAR', modelName: 'RADAR', modelAsShown: 'RADAR — Pick up' }
];

const GEELY_VARIANTS_BY_MODEL = {
  AZKARRA: [
    { variantCode: 'MR6453D01GC', variant: 'AZKARRA 1.5 COMFORT 2WD' },
    { variantCode: 'MR6453D01GL', variant: 'AZKARRA 1.5 LUXURY 2WD' },
    { variantCode: 'MR6453D02GF', variant: 'AZKARRA 1.5 FULL OPTION 4WD' },
    { variantCode: 'MR6453D02GL', variant: 'AZKARRA 1.5 LUXURY 4WD' }
  ],
  BINRAY: [
    { variantCode: 'MR7102C03GC', variant: 'BINRAY 1.0 STANDARD' },
    { variantCode: 'MR7102C03GL', variant: 'BINRAY 1.0 Luxury' }
  ],
  CITYRAY: [
    { variantCode: 'SX2115GC', variant: 'CITYRAY 1.5TD GC' },
    { variantCode: 'SX2115GF+', variant: 'CITYRAY 1.5TD GF+' },
    { variantCode: 'SX2115GK', variant: 'CITYRAY 1.5TD GK' }
  ],
  COOLRAY: [
    { variantCode: 'SX1115GF', variant: 'COOLRAY 1.5T GF' },
    { variantCode: 'SX1115GF+', variant: 'COOLRAY 1.5T GF+' },
    { variantCode: 'SX1115GK', variant: 'COOLRAY 1.5T GK' },
    { variantCode: 'SX1115GL', variant: 'COOLRAY 1.5T GL' }
  ],
  EMGRAND: [
    { variantCode: 'SS11-A115GF', variant: 'EMGRAND 1.5D GF' },
    { variantCode: 'SS11-A115GS', variant: 'EMGRAND 1.5D GS' },
    { variantCode: 'SS1115GK', variant: 'EMGRAND 1.5L GK' },
    { variantCode: 'SS1115GS', variant: 'EMGRAND 1.5L GS' }
  ],
  'EMGRAND L EM-i': [
    { variantCode: 'P162 PHEV PRO', variant: 'EMGRAND L EM-i PRO' }
  ],
  'EMGRAND L PHEV': [
    { variantCode: 'EMI PRO', variant: 'EMGRAND L EM-i PRO' }
  ],
  EX5: [
    { variantCode: 'EX5 MAX', variant: 'EX5 MAX' },
    { variantCode: 'EX5 MAX+', variant: 'EX5 MAX+' },
    { variantCode: 'EX5 PRO', variant: 'EX5 PRO' }
  ],
  GALAXY: [
    { variantCode: 'E8', variant: 'GALAXY E8 GF' }
  ],
  GEOMETRYC: [
    { variantCode: 'GE13R400GS', variant: 'GEOMETRY C R400 GS' },
    { variantCode: 'GE13R550GF', variant: 'GEOMETRY C R550 GF' },
    { variantCode: 'GE13R550GFBLK', variant: 'GEOMETRY C R550 GF (Black Roof)' }
  ],
  'GX3 PRO': [
    { variantCode: 'NX2115GF', variant: 'GX3 PRO 1.5L GF' },
    { variantCode: 'NX2115GK', variant: 'GX3 PRO 1.5L GK' }
  ],
  MONJARO: [
    { variantCode: 'KX1120GF', variant: 'MONJARO 2.0T GF' },
    { variantCode: 'KX1120GF+', variant: 'MONJARO 2.0T GF+' },
    { variantCode: 'KX1120GK', variant: 'MONJARO 2.0T GK' }
  ],
  OKAVANGO: [
    { variantCode: 'VX1120GF', variant: 'OKAVANGO 2.0T GF' },
    { variantCode: 'VX1120GF+ ADAS', variant: 'OKAVANGO 2.0T GF+ ADAS' },
    { variantCode: 'VX1120GK', variant: 'OKAVANGO 2.0T GK' },
    { variantCode: 'VX1120GK+', variant: 'OKAVANGO 2.0T GK+' }
  ],
  PREFACE: [
    { variantCode: 'FS1115HEV', variant: 'PREFACE 1.5TD HEV' },
    { variantCode: 'FS1120GF', variant: 'PREFACE 2.0T GF' },
    { variantCode: 'FS1120GL', variant: 'PREFACE 2.0T GL' }
  ],
  STARRAY: [
    { variantCode: 'FX1120GF', variant: 'STARRAY 2.0TD GF' },
    { variantCode: 'FX1120GF+', variant: 'STARRAY 2.0TD GF+' },
    { variantCode: 'FX1120GF+4WD', variant: 'STARRAY 2.0TD GF+ 4WD' },
    { variantCode: 'FX1120GK', variant: 'STARRAY 2.0TD GK' },
    { variantCode: 'FX1120GL', variant: 'STARRAY 2.0TD GL' }
  ],
  TUGELLA: [
    { variantCode: 'FY1120GF', variant: 'TUGELLA 2.0TD GF 2WD' },
    { variantCode: 'FY1120GF(Black)', variant: 'TUGELLA 2.0TD GF 2WD (Black Edition)' },
    { variantCode: 'FY1120GF+', variant: 'TUGELLA 2.0TD GF+ 4WD' },
    { variantCode: 'FY1120GF+Black', variant: 'TUGELLA 2.0TD GF+ 4WD (Black Edition)' },
    { variantCode: 'FY1120GL', variant: 'TUGELLA 2.0TD GL 2WD' },
    { variantCode: 'FY1120GL(Black)', variant: 'TUGELLA 2.0TD GL 2WD (Black Edition)' },
    { variantCode: 'MR6463D07-GF', variant: 'TUGELLA MR6463D07-GF' }
  ],
  'EMGRAND X7': [
    { variantCode: 'NL-3', variant: 'EMGRAND X7' }
  ],
  GS: [
    { variantCode: 'FE-7', variant: 'GS' }
  ],
  OTHERS: [
    { variantCode: 'OTHERS', variant: 'OTHERS' }
  ],
  RADAR: [
    { variantCode: 'RD6-LUX(86)', variant: 'RADAR RD6-LUX(86)' },
    { variantCode: 'RD6-MID4WD(86)', variant: 'RADAR RD6 - MID 4WD (86)' },
    { variantCode: 'RD6-STD(63)', variant: 'RADAR RD6-STD(63)' },
    { variantCode: 'RD6ULTRA4WD(73)', variant: 'RADAR RD6 - ULTRA 4WD (73)' }
  ]
};

export default function AddNewVehicleModal({
  isOpen = false,
  onClose,
  onSuccess
}) {
  const { customer, group: contextGroup } = useCustomer();

  // Customer Details (Read-only)
  const defaultBrand = useMemo(() => {
    const raw = contextGroup || customer?.keyloopGroup || customer?.make || customer?.vehicleMake || 'BMW';
    const found = BRAND_MANUFACTURERS.find(
      b => b.id.toUpperCase() === String(raw).toUpperCase() || b.label.toUpperCase() === String(raw).toUpperCase()
    );
    return found ? found.id : 'BMW';
  }, [contextGroup, customer]);

  const [selectedBrand, setSelectedBrand] = useState('BMW');
  const customerId = customer?.customerNumber || '';
  const customerName =
    customer?.fullName ||
    customer?.customerName ||
    [customer?.firstName, customer?.surname].filter(Boolean).join(' ') ||
    '';

  // Form Fields
  const [selectedChassis, setSelectedChassis] = useState('');
  const [selectedVariantCode, setSelectedVariantCode] = useState('');
  const [customVariantCode, setCustomVariantCode] = useState('');
  const [description, setDescription] = useState('');

  const [registrationNumber, setRegistrationNumber] = useState('');
  const [vin, setVin] = useState('');
  const [registrationDate, setRegistrationDate] = useState(
    () => new Date().toISOString().split('T')[0]
  );
  const [odometer, setOdometer] = useState('0');
  const [odometerType, setOdometerType] = useState('Kilometres');
  const [fuelType, setFuelType] = useState('Petrol');
  const [engineNumber, setEngineNumber] = useState('');

  // Dropdown UI states
  const [isModelDropdownOpen, setIsModelDropdownOpen] = useState(false);
  const [modelSearch, setModelSearch] = useState('');
  const modelDropdownRef = useRef(null);
  const searchInputRef = useRef(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedBrand(defaultBrand);
      setSelectedChassis('');
      setSelectedVariantCode('');
      setCustomVariantCode('');
      setDescription('');
      setRegistrationNumber('');
      setVin('');
      setRegistrationDate(new Date().toISOString().split('T')[0]);
      setOdometer('0');
      setOdometerType('Kilometres');
      setFuelType('Petrol');
      setEngineNumber('');
      setModelSearch('');
      setIsModelDropdownOpen(false);
      setErrorMessage('');
      setSuccessMessage('');
      setSubmitting(false);
    }
  }, [isOpen, defaultBrand]);

  const handleBrandChange = (newBrand) => {
    setSelectedBrand(newBrand);
    setSelectedChassis('');
    setSelectedVariantCode('');
    setCustomVariantCode('');
    setDescription('');
    setModelSearch('');
    setIsModelDropdownOpen(false);
  };

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (modelDropdownRef.current && !modelDropdownRef.current.contains(e.target)) {
        setIsModelDropdownOpen(false);
      }
    }
    if (isModelDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      // Auto focus search input
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isModelDropdownOpen]);

  // Models for the selected brand
  const currentBrandModels = useMemo(() => {
    const upperBrand = String(selectedBrand).toUpperCase();
    if (upperBrand === 'BMW') {
      return BMW_MODELS;
    }
    if (upperBrand === 'INEOS') {
      return INEOS_MODELS;
    }
    if (upperBrand.includes('GEELY')) {
      return GEELY_MODELS;
    }
    const rawList = getModelsForBrand(selectedBrand);
    if (Array.isArray(rawList) && rawList.length > 0) {
      return rawList.map(m => ({
        chassisCode: m,
        modelName: m,
        modelAsShown: `${selectedBrand} ${m}`
      }));
    }
    return [
      {
        chassisCode: 'Standard',
        modelName: 'Standard',
        modelAsShown: `${selectedBrand} Standard`
      }
    ];
  }, [selectedBrand]);

  // Filtered models for search inside dropdown
  const filteredModels = useMemo(() => {
    if (!modelSearch.trim()) return currentBrandModels;
    const q = modelSearch.toLowerCase();
    return currentBrandModels.filter(
      m =>
        m.modelAsShown.toLowerCase().includes(q) ||
        m.chassisCode.toLowerCase().includes(q) ||
        m.modelName.toLowerCase().includes(q)
    );
  }, [currentBrandModels, modelSearch]);

  // Current selected model
  const currentModel = useMemo(() => {
    return currentBrandModels.find(m => m.chassisCode === selectedChassis);
  }, [currentBrandModels, selectedChassis]);

  // Available variants for selected chassis
  const availableVariants = useMemo(() => {
    if (!selectedChassis) return [];
    const upperBrand = String(selectedBrand).toUpperCase();
    if (upperBrand === 'BMW') {
      return getVariantsForModel(selectedChassis);
    }
    if (upperBrand === 'INEOS') {
      return INEOS_VARIANTS_BY_MODEL[selectedChassis] || [];
    }
    if (upperBrand.includes('GEELY')) {
      return GEELY_VARIANTS_BY_MODEL[selectedChassis] || [];
    }
    return [
      { variantCode: 'STD', variant: 'Standard' }
    ];
  }, [selectedBrand, selectedChassis]);

  // Select a model from custom dropdown
  const handleSelectModel = model => {
    setSelectedChassis(model.chassisCode);
    const upperBrand = String(selectedBrand).toUpperCase();
    setSelectedVariantCode(upperBrand === 'BMW' || upperBrand === 'INEOS' ? '' : 'STD');
    setCustomVariantCode('');
    setDescription(`${selectedBrand} ${model.modelName}`);
    setIsModelDropdownOpen(false);
    setModelSearch('');
  };

  // Handle variant change
  const handleVariantChange = e => {
    const code = e.target.value;
    setSelectedVariantCode(code);
    if (code && code !== '__CUSTOM__') {
      const v = availableVariants.find(item => item.variantCode === code);
      if (v && currentModel) {
        setDescription(`${selectedBrand} ${currentModel.modelName} ${v.variant}`);
      }
    }
  };

  // Submit Handler
  const handleSubmit = async e => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const cleanVin = vin.trim().toUpperCase();
    const cleanPlate = registrationNumber.trim().toUpperCase();
    const cleanModel = selectedChassis.trim();
    const cleanVariant = (
      selectedVariantCode === '__CUSTOM__' ? customVariantCode : selectedVariantCode
    ).trim();

    if (!cleanModel) {
      setErrorMessage(`Please select a ${selectedBrand} Model / Chassis.`);
      return;
    }
    if (!cleanVariant) {
      setErrorMessage('Please select or enter a Variant Code.');
      return;
    }
    if (!cleanPlate) {
      setErrorMessage('Registration / License Plate Number is required.');
      return;
    }
    if (!cleanVin) {
      setErrorMessage('VIN is required.');
      return;
    }
    if (cleanVin.length !== 17) {
      setErrorMessage(`VIN must be exactly 17 characters (currently ${cleanVin.length}).`);
      return;
    }

    setSubmitting(true);

    const rawBranch = String(customer?.branchCode || '10').split(' - ')[0].trim();
    const safeBranchCode = rawBranch === '210' || rawBranch === '410' ? '10' : rawBranch || '10';
    const isIneosBrand = String(selectedBrand || '').toUpperCase() === 'INEOS';
    const normalizedManufacturer = isIneosBrand ? 'Ineos' : selectedBrand;

    const payloadDetails = {
      group: selectedBrand,
      branchCode: safeBranchCode,
      manufacturer: normalizedManufacturer,
      ...(isIneosBrand ? {} : { brand: normalizedManufacturer, make: normalizedManufacturer }),
      customerId: String(customerId).trim(),
      customerName: customerName.trim() || undefined,
      registrationNumber: cleanPlate,
      model: cleanModel,
      variant: cleanVariant,
      description: description.trim() || `${selectedBrand} ${currentModel?.modelName || cleanModel}`,
      odometerType: odometerType || 'Kilometres',
      odometer: odometer.trim() || '0',
      vin: cleanVin,
      engineNumber: engineNumber.trim() || undefined,
      fuelType: fuelType || 'Petrol',
      registrationDate: registrationDate || undefined
    };

    try {
      const res = await linkNewVehicleToCustomer(payloadDetails);
      if (res && res.ok) {
        setSuccessMessage('Vehicle successfully linked to customer!');
        setTimeout(() => {
          if (onSuccess) onSuccess(payloadDetails);
          if (onClose) onClose();
        }, 800);
      } else {
        const errDetail =
          res?.data?.error || res?.data?.message || res?.error || 'Failed to submit vehicle linkage request';
        setErrorMessage(typeof errDetail === 'string' ? errDetail : JSON.stringify(errDetail));
      }
    } catch (err) {
      console.error('Error in linkNewVehicleToCustomer:', err);
      setErrorMessage(err.message || 'Network / Server connection error');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-fadeIn"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl overflow-hidden border border-gray-200 flex flex-col max-h-[95vh]">
        
        {/* Compact Header */}
        <div className="flex items-center justify-between px-5 py-3 bg-gradient-to-r from-emerald-600 to-teal-700 text-white">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-white/15 rounded-lg">
              <FaCar className="text-base" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold leading-tight">Add New Vehicle</h2>
              <p className="text-[11px] text-emerald-100 font-normal">
                Link new vehicle to customer profile
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="p-1.5 text-white/80 hover:text-white hover:bg-white/15 rounded-md transition-colors cursor-pointer"
          >
            <FaTimes className="text-xs" />
          </button>
        </div>

        {/* Read-only Customer Information Banner */}
        <div className="px-5 py-2.5 bg-slate-100/90 border-b border-slate-200 flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <FaIdBadge className="text-slate-500 text-xs" />
            <span className="text-slate-500">Customer ID:</span>
            <span className="font-bold text-slate-800 bg-white px-2 py-0.5 rounded border border-slate-200">
              {customerId || 'N/A'}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <FaUser className="text-slate-500 text-xs" />
            <span className="text-slate-500">Customer Name:</span>
            <span className="font-bold text-slate-800 bg-white px-2 py-0.5 rounded border border-slate-200">
              {customerName || 'N/A'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 ml-auto">
            <FaBuilding className="text-slate-500 text-xs" />
            <label htmlFor="vehicle-brand-select" className="text-slate-600 font-semibold cursor-pointer">
              Brand:
            </label>
            <div className="relative">
              <select
                id="vehicle-brand-select"
                value={selectedBrand}
                onChange={(e) => handleBrandChange(e.target.value)}
                disabled={submitting}
                className="font-bold text-xs text-emerald-800 bg-white border border-emerald-300 hover:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 px-2.5 py-1 rounded-md cursor-pointer shadow-2xs transition-all pr-6 appearance-none disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {BRAND_MANUFACTURERS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
              <FaChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-emerald-600 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          
          {/* Error & Success Feedback */}
          {errorMessage && (
            <div className="flex items-center gap-2 p-2.5 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs font-semibold">
              <FaExclamationTriangle className="text-sm shrink-0" />
              <div className="flex-1">{errorMessage}</div>
            </div>
          )}

          {successMessage && (
            <div className="flex items-center gap-2 p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold">
              <FaCheckCircle className="text-sm shrink-0 text-emerald-600" />
              <div className="flex-1">{successMessage}</div>
            </div>
          )}

          {/* Grid Section 1: Model & Variant */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            
            {/* Modern Searchable Dropdown for Model */}
            <div className="relative" ref={modelDropdownRef}>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold text-slate-700">
                  Model (Chassis Code) <span className="text-red-500">*</span>
                </label>
                {selectedChassis && (
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                    Code: {selectedChassis}
                  </span>
                )}
              </div>

              {/* Dropdown trigger button */}
              <button
                type="button"
                onClick={() => setIsModelDropdownOpen(!isModelDropdownOpen)}
                className={`w-full flex items-center justify-between px-3 py-2 bg-white border rounded-lg text-xs font-medium text-left transition-all cursor-pointer ${
                  isModelDropdownOpen
                    ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                    : 'border-slate-300 hover:border-slate-400'
                }`}
              >
                <span className={currentModel ? 'text-slate-900 font-semibold' : 'text-slate-400'}>
                  {currentModel ? currentModel.modelAsShown : '-- Select Model / Chassis --'}
                </span>
                <FaChevronDown
                  className={`text-[10px] text-slate-400 transition-transform ${
                    isModelDropdownOpen ? 'rotate-180 text-emerald-600' : ''
                  }`}
                />
              </button>

              {/* Dropdown Popup with search inside */}
              {isModelDropdownOpen && (
                <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden animate-fadeIn">
                  
                  {/* Search inside dropdown */}
                  <div className="p-2 border-b border-slate-100 bg-slate-50 flex items-center gap-2">
                    <FaSearch className="text-slate-400 text-xs shrink-0" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={modelSearch}
                      onChange={e => setModelSearch(e.target.value)}
                      placeholder="Search model or chassis code (e.g. X5, F95, G26)..."
                      className="w-full bg-transparent text-xs text-slate-800 placeholder-slate-400 outline-hidden"
                    />
                    {modelSearch && (
                      <button
                        type="button"
                        onClick={() => setModelSearch('')}
                        className="text-slate-400 hover:text-slate-600 text-[10px] p-0.5"
                      >
                        <FaTimes />
                      </button>
                    )}
                  </div>

                  {/* Scrollable Model List */}
                  <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 text-xs">
                    {filteredModels.length === 0 ? (
                      <div className="p-3 text-center text-slate-400 text-xs">
                        No models matching "{modelSearch}"
                      </div>
                    ) : (
                      filteredModels.map(m => {
                        const isSelected = m.chassisCode === selectedChassis;
                        return (
                          <button
                            key={m.chassisCode}
                            type="button"
                            onClick={() => handleSelectModel(m)}
                            className={`w-full flex items-center justify-between px-3 py-2 text-left hover:bg-emerald-50 transition-colors cursor-pointer ${
                              isSelected ? 'bg-emerald-50/80 font-bold text-emerald-900' : 'text-slate-700'
                            }`}
                          >
                            <span className="truncate">{m.modelAsShown}</span>
                            <span className="text-[10px] font-mono font-bold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded shrink-0 ml-2">
                              {m.chassisCode}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Variant Dropdown */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold text-slate-700">
                  Variant Code <span className="text-red-500">*</span>
                </label>
                {selectedVariantCode && selectedVariantCode !== '__CUSTOM__' && (
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                    Code: {selectedVariantCode}
                  </span>
                )}
              </div>
              <select
                value={selectedVariantCode}
                onChange={handleVariantChange}
                disabled={!selectedChassis}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-hidden transition-all disabled:bg-slate-100 disabled:text-slate-400 cursor-pointer"
                required
              >
                <option value="">
                  {!selectedChassis
                    ? '-- Select Model First --'
                    : availableVariants.length > 0
                    ? '-- Select Variant --'
                    : '-- No standard variant --'}
                </option>
                {availableVariants.map(v => (
                  <option key={v.variantCode || v.variant} value={v.variantCode}>
                    {v.variant} ({v.variantCode})
                  </option>
                ))}
                <option value="__CUSTOM__">Other / Manual Variant Code...</option>
              </select>

              {selectedVariantCode === '__CUSTOM__' && (
                <input
                  type="text"
                  value={customVariantCode}
                  onChange={e => setCustomVariantCode(e.target.value.toUpperCase())}
                  placeholder="Enter Variant Code (e.g. 11ET)"
                  className="mt-1.5 w-full px-3 py-1.5 bg-white border border-emerald-400 rounded-lg text-xs font-mono font-bold uppercase outline-hidden focus:ring-2 focus:ring-emerald-500/20"
                  required
                />
              )}
            </div>
          </div>

          {/* Vehicle Description */}
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Vehicle Description
            </label>
            <input
              type="text"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="e.g. BMW X5 xDrive45e M Sport, Phytonic Blue"
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-hidden transition-all"
            />
          </div>

          {/* Grid Section 2: Plate, VIN, Reg Date */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Registration / Plate <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={registrationNumber}
                onChange={e => setRegistrationNumber(e.target.value.toUpperCase())}
                placeholder="e.g. K 15638"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-800 tracking-wider focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-hidden transition-all uppercase"
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold text-slate-700">
                  VIN (17 Chars) <span className="text-red-500">*</span>
                </label>
                <span
                  className={`text-[10px] font-mono font-bold ${
                    vin.length === 17 ? 'text-emerald-600' : 'text-slate-400'
                  }`}
                >
                  {vin.length}/17
                </span>
              </div>
              <input
                type="text"
                value={vin}
                maxLength={17}
                onChange={e => setVin(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                placeholder="17-character VIN"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-800 tracking-wider focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-hidden transition-all uppercase"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Registration Date
              </label>
              <input
                type="date"
                value={registrationDate}
                onChange={e => setRegistrationDate(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-hidden transition-all"
              />
            </div>
          </div>

          {/* Grid Section 3: Mileage, Fuel, Engine */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Odometer Reading
              </label>
              <input
                type="number"
                value={odometer}
                onChange={e => setOdometer(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-hidden transition-all"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Odometer Unit
              </label>
              <select
                value={odometerType}
                onChange={e => setOdometerType(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-hidden transition-all cursor-pointer"
              >
                {ODOMETER_TYPES.map(unit => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Fuel Type
              </label>
              <select
                value={fuelType}
                onChange={e => setFuelType(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-hidden transition-all cursor-pointer"
              >
                {FUEL_TYPES.map(fuel => (
                  <option key={fuel} value={fuel}>
                    {fuel}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Engine Number
              </label>
              <input
                type="text"
                value={engineNumber}
                onChange={e => setEngineNumber(e.target.value)}
                placeholder="e.g. B58B30M..."
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-mono font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-hidden transition-all"
              />
            </div>
          </div>

          {/* Footer Action Bar */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-lg text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm hover:shadow cursor-pointer disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <FaSpinner className="animate-spin text-xs" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <FaPlusCircle className="text-xs" />
                  <span>Link Vehicle to Customer</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

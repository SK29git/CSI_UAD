/**
 * Complaint Classification Hierarchy and Standardized Metadata
 * Derived from official AGMC CCaaS / CRM mapping.
 */

export const COMPLAINT_BRANCHES = [
  "10 - Sheikh Zayed Rd",
  "11 - Body & Paint Centre",
  "20 - Sharjah",
  "25 - Sajja Yard",
  "30 - Ras Al Khaimah",
  "40 - Deira",
  "50 - Fujairah",
  "60 - Motor City",
  "70 - City Walk",
  "99 - Head Office"
];

export const COMPLAINT_DEPARTMENTS = [
  "Service",
  "Sales",
  "Parts",
  "Accounts",
  "Business Development Centre",
  "Rentals",
  "Balance Sheet"
];

export const COMPLAINT_SOURCES = [
  "Customer Call",
  "Customer Walk-in",
  "Email",
  "AGMC BMW Website",
  "BMW Middle East",
  "CSI",
  "DED",
  "Feedback Form",
  "Happiness Counter",
  "OCMS",
  "Social Media",
  "VOC"
];

export const COMPLAINT_PRIORITIES = [
  "Urgent",
  "Normal"
];

export const INEOS_COMPLAINT_BRANCHES = [
  "10 - Ineos - SZR",
  "25 - Ineos - Sajja",
  "40 - Ineos - Deira",
  "80 - Ineos - Abu Dhabi",
  "99 - Ineos- Head Office"
];

export const INEOS_COMPLAINT_DEPARTMENTS = [
  "Service",
  "Sales",
  "Parts",
  "Accounts",
  "Business Development Centre",
  "Rentals"
];

export const INEOS_COMPLAINT_SOURCES = [
  "Customer Email",
  "Google Review",
  "Inbound Call",
  "Internal",
  "Social Media",
  "Survey",
  "WhatsApp"
];

export const INEOS_COMPLAINT_PRIORITIES = [
  "High",
  "Medium",
  "Low"
];

export const INEOS_COMPLAINT_GROUPS = [
  "Call Centre",
  "Complaint General",
  "Logistics",
  "Parts Complaint",
  "Sales Complaint",
  "Suggestion",
  "Workshop Complaint"
];

export const INEOS_GROUPS_BY_DEPARTMENT = {
  "Accounts": ["Complaint General", "Logistics", "Suggestion"],
  "Business Development Centre": ["Call Centre", "Complaint General", "Logistics", "Suggestion"],
  "Parts": ["Complaint General", "Logistics", "Parts Complaint", "Suggestion"],
  "Rentals": ["Complaint General", "Logistics", "Suggestion"],
  "Sales": ["Complaint General", "Logistics", "Sales Complaint", "Suggestion"],
  "Service": ["Complaint General", "Logistics", "Suggestion", "Workshop Complaint"]
};

export const INEOS_COMPLAINT_CATEGORIES_BY_GROUP = {
  "Complaint General": [
    "Attitude & Customer approach",
    "Equipment breakdown",
    "Job not  correct first time",
    "Lack of Manpower",
    "Lack of monitoringTeam leader",
    "Lack of space  Small workshop",
    "Lack of supervision",
    "Lack of team work",
    "Others",
    "Process Change",
    "Ramadan/Eid /Public holidays",
    "Unplanned schedule",
    "Workshop overloaded"
  ],
  "Logistics": [
    "Attitude of the Driver",
    "Carelessness of the driver",
    "Clealiness of the RAC",
    "Customer Service handling",
    "InconvenienceShuttle dropoff",
    "Others",
    "Unavailability of RAC"
  ],
  "Suggestion": [
    "Attitude and customer approach",
    "Communication",
    "Customer Service etiquette",
    "Not applicable",
    "Others"
  ],
  "Call Centre": [
    "Attitude and customer approach",
    "Carelessness or negligence of the staff",
    "Inappropriate usage of System/Phones",
    "Incomplete system update",
    "Incomplete/Incorrect booking",
    "Lack of manpower (weekly off/Leave)",
    "Lack of proactiveness of staff",
    "No ownership taken",
    "Others",
    "Phone lines not answered promptly",
    "SCP not followed  Alternate transport",
    "Telephone ettiquette not followed",
    "Unavailability of Arabic Speaking Staff",
    "Usage of wrong choice of words",
    "Wrong/Incorrect information"
  ],
  "Parts Complaint": [
    "Faulty Parts",
    "High Price",
    "Other Complaints",
    "Parts Delay",
    "Parts Unavailability",
    "Representative Attitude",
    "Wrong Order Placed"
  ],
  "Sales Complaint": [
    "Attitude",
    "Credibility",
    "Delivery Condition",
    "Followup",
    "Offers",
    "Other Complaint",
    "Quality Concerns"
  ],
  "Workshop Complaint": [
    "ComeBack Job",
    "ComeBack With Other faults",
    "Damage or Fault in door",
    "Fuel Consumption",
    "High Pricing",
    "Insurance Approval delay",
    "Job Quality Concern",
    "Other Complaints",
    "Quality Control Remarks",
    "Repair Quotation delay",
    "Vehicle Cleanliness",
    "Warranty Claim",
    "Wrong diagnosis"
  ]
};

export const GEELY_COMPLAINT_BRANCHES = [
  "08 - Autostar Head Office",
  "09 - ABAG Head Office",
  "10 - Geely Group - SZR",
  "20 - Geely Group - Sharjah",
  "25 - Geely Group - Sajja",
  "30 - Geely Group - RAK",
  "40 - Geely Group - Deira",
  "45 - Geely Group - Yard",
  "50 - Geely Group - Fujairah",
  "80 - Geely Group  - Abu Dhabi",
  "81 - Geely Group-Mussafah-AUH",
  "90 - Geely Group - Al Ain",
  "99 - Geely Group - Head Office"
];

export const GEELY_COMPLAINT_DEPARTMENTS = [
  "Service",
  "Sales",
  "Parts",
  "Accounts",
  "Business Development Centre",
  "Balance Sheet",
  "Rentals"
];

export const GEELY_COMPLAINT_SOURCES = [
  "Email",
  "Google Review",
  "Inbound Call",
  "Social Media",
  "Survey",
  "WhatsApp"
];

export const GEELY_COMPLAINT_PRIORITIES = [
  "Urgent",
  "Normal"
];

export const GEELY_GROUPS_BY_DEPARTMENT = {
  "Accounts": ["Process", "Technical"],
  "Balance Sheet": [],
  "Business Development Centre": ["Customer", "Facility", "Process", "Staff", "Technical"],
  "Parts": ["Process", "Staff", "Technical"],
  "Rentals": [],
  "Sales": [],
  "Service": [
    "Maintenance_Quality",
    "Product_Quality",
    "Service_Quality",
    "Spare_part",
    "Warranty_and_policy"
  ]
};

export const GEELY_ALL_CATEGORIES = [
  "AC and airbag",
  "Attachment and others",
  "Attitude and Behavior",
  "Attitude and Customer approach of the Staff",
  "Autoline issue",
  "Background Noise",
  "Billing Errors",
  "Bodywork",
  "Braking system",
  "Car got scratsh or damage during service",
  "Car not clean after service",
  "Cheap Aftermarket Parts",
  "Claims due to external forces",
  "Claims for overdue warranty",
  "Clutch",
  "Communications",
  "Customer current details not updated",
  "Customer dissatisfaction with overall purchase experience   CRMC30",
  "Customer Handling Skills",
  "Delay / No Reply",
  "Delay from Third party driver provider",
  "Delay in delivery",
  "Delay in supply",
  "Delayed Vehicle Delivery",
  "Delays in finalizing the sales transaction",
  "Demo car not properly prepared",
  "Didn't arrange pickup/ drop-off on time",
  "Difficulty Scheduling Test Drives",
  "Dissatisfaction with the breakdown of financing options",
  "dissatisfied with the route",
  "Drop off & Pick up service-recovery",
  "Duration of the Test Drives",
  "Electrical appliances",
  "Email",
  "Empathy",
  "Engine/Motor",
  "Excessive wait times for completing paperwork.",
  "Fault not resolved",
  "Faulty Parts",
  "Financing Terms",
  "Front and rear axles and suspension",
  "Gearbox",
  "Hidden fees",
  "High customer demand",
  "Ignored Recommendations",
  "Inadequate handover explanation and product knowledge",
  "Inconsistent Info",
  "Incorrect Booking",
  "Incorrect/Incomplete Information",
  "Indeterminable",
  "Insurance Delay",
  "Items missing",
  "Key features not highlighted effectively",
  "Lack of empathy or understanding",
  "Lack of follow-up communication and support after the sale",
  "Lack of knowledge",
  "Lack of knowledge about vehicle technology/options",
  "Lack of product knowledge",
  "Lack of spare Part",
  "Lack of understanding of customer needs",
  "Language Problem",
  "Leasing Terms & conditions",
  "Loaner car not provided",
  "Marketing agreement(SMS/Email/Whatsapp)",
  "New problem after maintenance",
  "No explanation about service packages or accessories",
  "No loan car provided",
  "No prompt follow-up",
  "No test drive offered",
  "Not following the process",
  "Others",
  "Overpriced Parts",
  "Parts not available",
  "Payment Processing Issues",
  "Poor communication skills",
  "Poor M&G attitude and behavior",
  "Poor quality of spare parts",
  "Poor showroom conditions (unclean, bad smell, closed before communicated ti…",
  "Price discrepancies",
  "Price increased / Changed",
  "Refund Delay",
  "Repeated maintenance",
  "Rude or unprofessional behavior by SE",
  "SE rushed the handover process",
  "Service appointment",
  "Service attitude",
  "Service follow-up",
  "Service price",
  "Service process",
  "Service Waitting time",
  "Social Media/Chat Platform",
  "Staff availability",
  "Steering system",
  "Telephone System - not advanced",
  "The customer is not happy with the process",
  "The customer is not happy with the working hours",
  "trade-in evaluations",
  "Tyres",
  "Unable to diagnose faults",
  "Unavailability of Arabic Speaking Staff",
  "Unavailability of Desired demo car",
  "Unclean Waiting Area",
  "Unmet delivery promises",
  "Warranty rejection"
];

export const GEELY_CATEGORIES_BY_DEPT_GROUP = {
  "Accounts": {
    "Process": ["Refund Delay"]
  },
  "Business Development Centre": {
    "Customer": [
      "Attitude and Customer approach of the Staff",
      "Incorrect/Incomplete Information",
      "The customer is not happy with the process",
      "The customer is not happy with the working hours"
    ],
    "Facility": ["Background Noise"],
    "Staff": [
      "Attitude and Behavior",
      "Customer current details not updated",
      "Customer Handling Skills",
      "Didn't arrange pickup/ drop-off on time",
      "Empathy",
      "Incorrect Booking",
      "Incorrect/Incomplete Information",
      "Lack of knowledge",
      "Language Problem",
      "No prompt follow-up",
      "Not following the process"
    ]
  },
  "Service": {
    "Product_Quality": [
      "Clutch",
      "Gearbox",
      "AC and airbag",
      "Attachment and others",
      "Bodywork",
      "Braking system",
      "Electrical appliances",
      "Engine/Motor",
      "Front and rear axles and suspension",
      "Indeterminable",
      "Steering system",
      "Tyres"
    ],
    "Service_Quality": [
      "Car got scratsh or damage during service",
      "Car not clean after service",
      "Drop off & Pick up service-recovery",
      "Inconsistent Info",
      "Insurance Delay",
      "Items missing",
      "Loaner car not provided",
      "Others",
      "Service appointment",
      "Service attitude",
      "Service follow-up",
      "Service price",
      "Service process",
      "Service Waitting time",
      "Staff availability",
      "Unclean Waiting Area"
    ],
    "Spare_part": [
      "Delay in supply",
      "Lack of spare Part",
      "Others",
      "Overpriced Parts",
      "Poor quality of spare parts"
    ],
    "Warranty_and_policy": [
      "Claims due to external forces",
      "Claims for overdue warranty",
      "High customer demand",
      "No loan car provided",
      "Others",
      "Warranty rejection"
    ]
  }
};

export const COMPLAINT_HIERARCHY = {
  "Service": {
    "Process": [
      "Alternate transport - lack of drivers",
      "Booking period too long",
      "Delay in file creation/ adding vehicle",
      "Delay in insurance approval",
      "Delay in preparing service & warranty confirmation letter",
      "Delay in preparing service history letter",
      "Expensive Labor",
      "Inspection charge",
      "Issue after last visit",
      "Lack of Manpower",
      "Manufacturing product failure",
      "Non replenishment of tools",
      "Part Not Available Job incomplete - back order",
      "Pick and Drop- Scheduling and planning",
      "Process Change- T&C",
      "Process Delay",
      "Provide loaner car",
      "Repair period too long",
      "Repeated issue",
      "Required Documents",
      "Roadside assistance",
      "Service/ Warranty duration",
      "Unavailability of Arabic Speaking Staff",
      "Warranty -Extension delayed",
      "Warranty Claim"
    ],
    "Staff": [
      "Attitude and behavior",
      "Customer current details not updated",
      "Customer Handling Skills",
      "Delay in providing quotation",
      "Delay in starting the job",
      "Didn't apply discount",
      "Didn't seek approval from the customer before repair/service",
      "Handover / informing the customer about the job carried out",
      "Improper scheduling",
      "Inappropriate tech Knowledge background",
      "Incorrect/Incomplete Information",
      "informing the customer about collection time",
      "Internal Damage/Accident",
      "Item missing",
      "Job card payment issue",
      "Lack of Pro-Activeness",
      "Lack of supervision by team leader",
      "Long waiting time dopping/collecting vehicles",
      "No prompt follow-up",
      "Not following the process",
      "Not offered alternate transportation",
      "Quality check not performed - Mechanical check",
      "Quality check not performed - Washing",
      "Service not updated on the system",
      "Wrong diagnosis"
    ],
    "Facility": [
      "Delivery Area",
      "Front desk crowded",
      "Inspection area",
      "Lack of hospitality",
      "Limited Space",
      "Parking space",
      "Service center hygiene",
      "Service center temperature",
      "Waiting Area"
    ],
    "Customer": [
      "Attitude and Customer approach against the Staff",
      "Customer early/late arrival",
      "Customer unwilling to remove items",
      "Incorrect/Incomplete Information",
      "The customer is not happy with the process",
      "The customer is not happy with the product",
      "The customer is not happy with the service",
      "The customer is not happy with the working hours"
    ],
    "Technical": [
      "Autoline issue",
      "Car noise / vibration",
      "Car software issue",
      "Connected drive issue",
      "Online Booking Integration (website and autoline)",
      "Product failure",
      "Telephone System - not advanced"
    ]
  },
  "Sales": {
    "Process": [
      "Demo car availability",
      "Insurance Policy",
      "Lack of Manpower",
      "Payment restrictions",
      "Pre-delivery inspection",
      "Process Change- T&C",
      "Process Delay",
      "Registration process",
      "Required Documents",
      "Stock availability",
      "Trade-in process",
      "Unavailability for the customer language",
      "Welcome gift"
    ],
    "Staff": [
      "Attitude and Behavior",
      "Car delivery delay",
      "Delay in test drive",
      "Explanation of car features",
      "Incorrect/Incomplete Information",
      "Lack of Pro-Activeness",
      "Lack of product knowledge",
      "Meet and Greet",
      "No prompt follow-up",
      "No test drive offered",
      "Not following the process",
      "Test drive routing",
      "Vehicle handover Experience"
    ],
    "Facility": [
      "Delivery Area",
      "Front desk crowded",
      "Lack of hospitality",
      "Limited Space",
      "Parking space",
      "Showroom Hygiene",
      "Showroom Layout",
      "Showroom Smell",
      "Showroom Temperature",
      "Waiting Area"
    ],
    "Customer": [
      "Attitude and Behavior",
      "Customer not happy with the evaluation",
      "Extend the PG session time",
      "Incorrect/Incomplete Information",
      "Short test drive duration",
      "The customer is not happy with the process",
      "The customer is not happy with the product",
      "The customer is not happy with the working hours"
    ],
    "Technical": [
      "Delivery stoppage - recall campaign",
      "Product issue"
    ]
  },
  "Parts": {
    "Process": [
      "Delay to receive the parts",
      "Expensive Parts",
      "Lack of Manpower",
      "Parts not available in the factory",
      "Process Change T&C",
      "Product Failure",
      "Require Documents",
      "Unavailability for the customer language",
      "Unavailability of parts"
    ],
    "Staff": [
      "Attitude and Behavior",
      "Customer current details not updated",
      "Customer Handling Skills",
      "Delay in placing the order",
      "Incorrect/Incomplete Information",
      "Lack of Pro-Activeness",
      "No Prompt Follow-Up",
      "Not Following the process"
    ],
    "Customer": [
      "Attitude and Customer approach of the staff",
      "Incorrect/Incomplete Information",
      "The customer is not happy with the process",
      "The customer is not happy with the product",
      "The customer is not happy with the working hours"
    ],
    "Facility": [
      "Limited Space",
      "Waiting Area"
    ],
    "Technical": [
      "System Issue",
      "Telephone System - Not Advanced"
    ]
  },
  "Accounts": {
    "Staff": [
      "Attitude and Behavior",
      "Customer Current details not updated",
      "Customer Handling Skills",
      "Delay in stating the process",
      "Incorrect/Incomplete Information",
      "Lack of Pro-Activeness",
      "No prompt Follow-up",
      "Not following the process"
    ],
    "Process": [
      "Delay in Refund Process",
      "Delay of online payment",
      "Process Change - T&C",
      "Required Documents",
      "Unavailability for the customer language"
    ],
    "Customer": [
      "Attitude and Customer Approach of the staff",
      "Incorrect/Incomplete Information",
      "The Customer is not happy with the process",
      "The customer is not happy with the working hours"
    ],
    "Technical": [
      "Payment System",
      "System Issue",
      "Telephone System - Not Advanced"
    ]
  },
  "Business Development Centre": {
    "Staff": [
      "Attitude and Behavior",
      "Communication Gap",
      "Customer current details not updated",
      "Customer Handling Skills",
      "Didn't arrange pickup/drop-off on time",
      "Empathy",
      "Incorrect Booking",
      "Incorrect/Incomplete information",
      "Lack of Knowledge",
      "Language Problem",
      "No Prompt Follow-up",
      "Not following the process"
    ],
    "Technical": [
      "Autoline issue",
      "B2B System",
      "Email",
      "ISPA",
      "Marketing Agreement (SMS/Email/WhatsApp)",
      "Payment Link portal",
      "S-Gate",
      "Salesforce",
      "Social Media/Chat Platform",
      "Telephone System - Not Advanced",
      "Zofeur Portal"
    ],
    "Process": [
      "Communications",
      "Delay from Third Party Driver Provider",
      "Delay from Third Party Recovery Provider",
      "Marketing updated information",
      "Unavailability of Arabic Speaking Staff"
    ],
    "Customer": [
      "Attitude and Customer approach of the staff",
      "Incorrect/Incomplete Information",
      "The customer is not happy with the process",
      "The customer is not happy with the working hours"
    ],
    "Facility": [
      "Background Noise"
    ]
  },
  "Rentals": {
    "Process": [
      "Car Condition",
      "Lack of Manpower",
      "Long Process",
      "Process Change - T&C",
      "Required Documents",
      "Unavailability for the customer language"
    ],
    "Staff": [
      "Attitude and Behavior",
      "Customer current details not updated",
      "Incorrect/Incomplete information",
      "No Prompt Follow-up",
      "Not following the process",
      "Process Delay"
    ],
    "Customer": [
      "Attitude and Customer approach of the staff",
      "Disagreed with T&C",
      "Incorrect/Incomplete information"
    ]
  },
  "Balance Sheet": {
    "General": [
      "Invoice / Billing Query",
      "Payment Discrepancy",
      "General Inquiry",
      "Statement of Account",
      "Other Balance Sheet Request"
    ]
  }
};

/**
 * Returns available groups for a given department.
 * @param {string} department
 * @returns {string[]}
 */
export function getGroupsForDepartment(department) {
  if (!department || !COMPLAINT_HIERARCHY[department]) {
    // Default fallback to Service groups
    return Object.keys(COMPLAINT_HIERARCHY["Service"]);
  }
  return Object.keys(COMPLAINT_HIERARCHY[department]);
}

/**
 * Returns available categories for a given department and group.
 * @param {string} department
 * @param {string} group
 * @returns {string[]}
 */
export function getCategoriesForDepartmentAndGroup(department, group) {
  if (!department || !COMPLAINT_HIERARCHY[department]) {
    return COMPLAINT_HIERARCHY["Service"]["Process"] || [];
  }
  const deptGroups = COMPLAINT_HIERARCHY[department];
  if (!group || !deptGroups[group]) {
    // Return first available group's categories
    const firstGroup = Object.keys(deptGroups)[0];
    return deptGroups[firstGroup] || [];
  }
  return deptGroups[group] || [];
}

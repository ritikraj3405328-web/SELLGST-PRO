export const INDIAN_STATE_CODES = {
  '01': 'Jammu & Kashmir',
  '02': 'Himachal Pradesh',
  '03': 'Punjab',
  '04': 'Chandigarh',
  '05': 'Uttarakhand',
  '06': 'Haryana',
  '07': 'Delhi',
  '08': 'Rajasthan',
  '09': 'Uttar Pradesh',
  '10': 'Bihar',
  '11': 'Sikkim',
  '12': 'Arunachal Pradesh',
  '13': 'Nagaland',
  '14': 'Manipur',
  '15': 'Mizoram',
  '16': 'Tripura',
  '17': 'Meghalaya',
  '18': 'Assam',
  '19': 'West Bengal',
  '20': 'Jharkhand',
  '21': 'Odisha',
  '22': 'Chhattisgarh',
  '23': 'Madhya Pradesh',
  '24': 'Gujarat',
  '26': 'Dadra & Nagar Haveli and Daman & Diu',
  '27': 'Maharashtra',
  '29': 'Karnataka',
  '30': 'Goa',
  '31': 'Lakshadweep',
  '32': 'Kerala',
  '33': 'Tamil Nadu',
  '34': 'Puducherry',
  '35': 'Andaman & Nicobar Islands',
  '36': 'Telangana',
  '37': 'Andhra Pradesh',
  '38': 'Ladakh',
};

export const COMMON_ECOM_HSN_CODES = [
  { hsn: '85371000', category: 'Electronics', description: 'Automatic Water Level Controllers & Switch Panels', gstRate: 18 },
  { hsn: '85044090', category: 'Electronics', description: 'Power Supply Adapters, SMPS & Chargers', gstRate: 18 },
  { hsn: '85183000', category: 'Electronics', description: 'Headphones, Earphones & Bluetooth Audio', gstRate: 18 },
  { hsn: '85131010', category: 'Electronics', description: 'Rechargeable LED Torches & Night Lamps', gstRate: 18 },
  { hsn: '39241090', category: 'Home & Kitchen', description: 'Plastic Kitchen Storage Containers & Organizers', gstRate: 18 },
  { hsn: '73239390', category: 'Home & Kitchen', description: 'Stainless Steel Utensils, Spice Racks & Flasks', gstRate: 12 },
  { hsn: '63026090', category: 'Home & Furnishing', description: 'Cotton Towels, Bedsheets & Cushion Covers', gstRate: 5 },
  { hsn: '61091000', category: 'Apparel', description: 'Cotton T-Shirts & Casual Knitwear (Under ₹1000)', gstRate: 5 },
  { hsn: '62044290', category: 'Apparel', description: 'Women Cotton Kurtis & Dresses', gstRate: 5 },
  { hsn: '62034200', category: 'Apparel', description: 'Men Denim Jeans & Trousers', gstRate: 12 },
  { hsn: '64041990', category: 'Footwear', description: 'Sports Shoes, Sneakers & Casual Footwear', gstRate: 12 },
  { hsn: '42022220', category: 'Bags & Travel', description: 'Backpacks, Handbags & Travel Organizer Pouches', gstRate: 18 },
  { hsn: '33049990', category: 'Beauty & Care', description: 'Skincare Creams, Serums & Face Wash', gstRate: 18 },
  { hsn: '33051090', category: 'Beauty & Care', description: 'Hair Oils, Shampoos & Conditioners', gstRate: 18 },
  { hsn: '95030030', category: 'Toys & Baby', description: 'Educational Plastic Toys & Activity Kits', gstRate: 12 },
  { hsn: '96190010', category: 'Baby Care', description: 'Baby Diapers & Sanitary Hygiene Products', gstRate: 12 },
  { hsn: '21069099', category: 'Quick Commerce & FMCG', description: 'Packaged Snacks, Health Mixes & Ready Foods', gstRate: 12 },
  { hsn: '09024020', category: 'Quick Commerce & FMCG', description: 'Packaged Tea Leaves & Herbal Infusions', gstRate: 5 },
  { hsn: '49011010', category: 'Books & Stationery', description: 'Printed Books & Study Guides', gstRate: 0 },
  { hsn: '48201090', category: 'Books & Stationery', description: 'Notebooks, Planners & Diaries', gstRate: 12 },
  { hsn: '91021100', category: 'Accessories', description: 'Wrist Watches & Smart Fitness Bands', gstRate: 18 },
  { hsn: '71171990', category: 'Accessories', description: 'Imitation Fashion Jewellery', gstRate: 3 },
];

export const MARKETPLACE_FEE_PRESETS = {
  Meesho: { commissionPct: 0, fixedFee: 0, shippingFee: 68, tcsPct: 0.5 },
  Amazon: { commissionPct: 12, fixedFee: 29, shippingFee: 65, tcsPct: 0.5 },
  Flipkart: { commissionPct: 14, fixedFee: 26, shippingFee: 62, tcsPct: 0.5 },
  Blinkit: { commissionPct: 15, fixedFee: 15, shippingFee: 35, tcsPct: 0.5 },
  Myntra: { commissionPct: 18, fixedFee: 20, shippingFee: 75, tcsPct: 0.5 },
  Nykaa: { commissionPct: 16, fixedFee: 18, shippingFee: 60, tcsPct: 0.5 },
  Snapdeal: { commissionPct: 10, fixedFee: 15, shippingFee: 58, tcsPct: 0.5 },
  FirstCry: { commissionPct: 15, fixedFee: 20, shippingFee: 64, tcsPct: 0.5 },
};

/**
 * Validate 15-character Indian GSTIN structure & extract State + PAN
 */
export function validateGstinFormat(rawGstin) {
  const gstin = String(rawGstin || '').trim().toUpperCase();
  if (!gstin) {
    return { valid: false, message: 'Please enter a 15-character GSTIN.' };
  }

  const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
  if (!gstinRegex.test(gstin)) {
    return {
      valid: false,
      message: 'Invalid GSTIN format. Expected 15 characters (e.g., 10AABCU9603R1ZM).',
    };
  }

  const stateCode = gstin.slice(0, 2);
  const stateName = INDIAN_STATE_CODES[stateCode];
  if (!stateName) {
    return {
      valid: false,
      message: `Unknown GST State Code "${stateCode}". Must be between 01 and 38.`,
    };
  }

  const pan = gstin.slice(2, 12);
  const entityTypeChar = pan[3];
  const entityLabels = {
    P: 'Individual / Proprietorship',
    C: 'Private / Public Limited Company',
    F: 'Partnership Firm / LLP',
    H: 'Hindu Undivided Family (HUF)',
    T: 'Trust',
  };

  return {
    valid: true,
    gstin,
    stateCode,
    stateName,
    pan,
    entityType: entityLabels[entityTypeChar] || 'Registered Business Entity',
    message: `Valid Active GSTIN Format • ${stateName} (${stateCode})`,
  };
}

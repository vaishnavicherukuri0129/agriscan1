/**
 * Scan2Farm AI - Andhra Pradesh Districts & Regional Demo Dataset
 * Note: Weather averages, common soil types, and regional crop notes are
 * illustrative demonstration values until verified with official AP/ANGRAU records.
 */
window.Scan2Farm = window.Scan2Farm || {};

window.Scan2Farm.STATES = [
  'Andhra Pradesh',
  'Telangana',
  'Karnataka',
  'Tamil Nadu',
  'Odisha',
  'Maharashtra'
];

window.Scan2Farm.AP_DISTRICTS = [
  {
    name: 'Visakhapatnam',
    region: 'North Coastal Andhra',
    lat: 17.6868, lon: 83.2185,
    defaultSoil: 'red', avgRainfall: 1050, avgTemp: 28, humidity: 74,
    seasons: 'Kharif (Jun–Oct), Rabi (Nov–Feb)',
    crops: ['rice', 'sugarcane', 'millets', 'turmeric', 'maize'],
    note: 'Coastal and agency upland mix; high humidity favors paddy and sugarcane in plains while millets and turmeric suit agency belts.'
  },
  {
    name: 'Vizianagaram',
    region: 'North Coastal Andhra',
    lat: 18.1067, lon: 83.3956,
    defaultSoil: 'red', avgRainfall: 1020, avgTemp: 29, humidity: 72,
    seasons: 'Kharif (Jun–Oct), Rabi (Nov–Feb)',
    crops: ['rice', 'maize', 'groundnut', 'sugarcane', 'millets'],
    note: 'Rainfed and tank-irrigated mix with strong Kharif paddy, maize, and groundnut cultivation.'
  },
  {
    name: 'Srikakulam',
    region: 'North Coastal Andhra',
    lat: 18.2949, lon: 83.8938,
    defaultSoil: 'loamy', avgRainfall: 1120, avgTemp: 28, humidity: 76,
    seasons: 'Kharif (Jun–Oct), Rabi (Nov–Feb)',
    crops: ['rice', 'pulses', 'groundnut', 'sugarcane', 'millets'],
    note: 'Vamsadhara and Nagavali river basins support paddy followed by pulses in rice-fallow conditions.'
  },
  {
    name: 'Anakapalli',
    region: 'North Coastal Andhra',
    lat: 17.6913, lon: 83.0039,
    defaultSoil: 'loamy', avgRainfall: 1030, avgTemp: 28, humidity: 73,
    seasons: 'Kharif (Jun–Oct), Rabi (Nov–Feb)',
    crops: ['sugarcane', 'rice', 'maize', 'turmeric', 'millets'],
    note: 'Known regionally for jaggery/sugarcane belts alongside paddy and upland maize.'
  },
  {
    name: 'Kakinada',
    region: 'Godavari Delta',
    lat: 16.9891, lon: 82.2475,
    defaultSoil: 'silty', avgRainfall: 1140, avgTemp: 29, humidity: 78,
    seasons: 'Kharif, Rabi, Rice-Fallow',
    crops: ['rice', 'pulses', 'sugarcane', 'maize'],
    note: 'Fertile coastal delta with high humidity and canal irrigation; watch cyclone/heavy rain alerts during monsoon.'
  },
  {
    name: 'East Godavari',
    region: 'Godavari Delta',
    lat: 17.0005, lon: 81.8040,
    defaultSoil: 'silty', avgRainfall: 1150, avgTemp: 29, humidity: 76,
    seasons: 'Kharif, Rabi, Rice-Fallow',
    crops: ['rice', 'sugarcane', 'turmeric', 'pulses', 'maize'],
    note: 'Rich alluvial Godavari delta soils ideal for two-season paddy and commercial crops with proper drainage.'
  },
  {
    name: 'West Godavari',
    region: 'Godavari Delta',
    lat: 16.7107, lon: 81.0952,
    defaultSoil: 'clay', avgRainfall: 1120, avgTemp: 29, humidity: 77,
    seasons: 'Kharif, Rabi',
    crops: ['rice', 'sugarcane', 'maize', 'pulses'],
    note: 'Major canal-irrigated rice bowl; heavy monsoon drainage management is key during late Kharif.'
  },
  {
    name: 'Eluru',
    region: 'Central Coastal Andhra',
    lat: 16.7107, lon: 81.0952,
    defaultSoil: 'loamy', avgRainfall: 1020, avgTemp: 30, humidity: 72,
    seasons: 'Kharif, Rabi',
    crops: ['rice', 'maize', 'chilli', 'cotton', 'pulses'],
    note: 'Transition belt from upland red/loam to fertile delta plains supporting diverse cereals and commercial crops.'
  },
  {
    name: 'Krishna',
    region: 'Krishna Delta',
    lat: 16.1875, lon: 81.1389,
    defaultSoil: 'clay', avgRainfall: 990, avgTemp: 30, humidity: 75,
    seasons: 'Kharif, Rabi, Rice-Fallow',
    crops: ['rice', 'pulses', 'cotton', 'chilli', 'sugarcane'],
    note: 'Fertile Krishna delta supports intensive paddy and black/green gram rice-fallow cropping.'
  },
  {
    name: 'Guntur',
    region: 'Krishna-Guntur Belt',
    lat: 16.3067, lon: 80.4365,
    defaultSoil: 'black', avgRainfall: 860, avgTemp: 31, humidity: 68,
    seasons: 'Kharif (Jun–Nov), Rabi (Nov–Mar)',
    crops: ['chilli', 'cotton', 'rice', 'turmeric', 'pulses'],
    note: 'Famous for chilli, cotton, and turmeric in moisture-retentive black and loamy soils alongside canal paddy.'
  },
  {
    name: 'Bapatla',
    region: 'South Coastal Andhra',
    lat: 15.9044, lon: 80.4675,
    defaultSoil: 'sandy', avgRainfall: 950, avgTemp: 30, humidity: 74,
    seasons: 'Kharif, Rabi',
    crops: ['rice', 'pulses', 'cotton', 'chilli', 'groundnut'],
    note: 'Blends coastal sandy stretches with canal-fed paddy and black cotton patches.'
  },
  {
    name: 'Prakasam',
    region: 'South Coastal Andhra',
    lat: 15.5057, lon: 80.0499,
    defaultSoil: 'black', avgRainfall: 760, avgTemp: 31, humidity: 64,
    seasons: 'Kharif, Rabi (important rainfed season)',
    crops: ['pulses', 'cotton', 'chilli', 'sunflower', 'millets'],
    note: 'Mix of black and red soils with moderate rainfall; pulses, cotton, and chilli respond well to careful moisture planning.'
  },
  {
    name: 'Nellore',
    region: 'South Coastal Andhra',
    lat: 14.4426, lon: 79.9865,
    defaultSoil: 'loamy', avgRainfall: 1040, avgTemp: 30, humidity: 73,
    seasons: 'Northeast Monsoon (Oct–Feb), Kharif',
    crops: ['rice', 'pulses', 'sugarcane', 'groundnut'],
    note: 'Receives significant rainfall during the Northeast Monsoon (Oct–Dec); timing paddy and pulses to seasonal rains is vital.'
  },
  {
    name: 'Tirupati',
    region: 'Southern Andhra',
    lat: 13.6288, lon: 79.4192,
    defaultSoil: 'red', avgRainfall: 920, avgTemp: 29, humidity: 67,
    seasons: 'Kharif, Rabi (Northeast Monsoon influenced)',
    crops: ['groundnut', 'rice', 'sugarcane', 'millets', 'pulses'],
    note: 'Predominantly red-loam stretches with tank and borewell irrigation supporting groundnut, paddy, and sugarcane.'
  },
  {
    name: 'Chittoor',
    region: 'Southern Andhra',
    lat: 13.2172, lon: 79.1003,
    defaultSoil: 'red', avgRainfall: 890, avgTemp: 28, humidity: 65,
    seasons: 'Kharif, Rabi',
    crops: ['groundnut', 'sugarcane', 'millets', 'maize', 'sunflower'],
    note: 'Pleasant elevated terrain with well-drained red soils well suited for groundnut, sugarcane, and millets.'
  },
  {
    name: 'Annamayya',
    region: 'Rayalaseema',
    lat: 14.0587, lon: 78.7510,
    defaultSoil: 'red', avgRainfall: 720, avgTemp: 30, humidity: 58,
    seasons: 'Kharif, Rabi',
    crops: ['groundnut', 'millets', 'maize', 'sunflower', 'pulses'],
    note: 'Semi-arid red-soil district where drip irrigation and drought-tolerant groundnut, millets, and pulses shine.'
  },
  {
    name: 'YSR Kadapa',
    region: 'Rayalaseema',
    lat: 14.4673, lon: 78.8242,
    defaultSoil: 'red', avgRainfall: 690, avgTemp: 32, humidity: 55,
    seasons: 'Kharif, Rabi',
    crops: ['turmeric', 'groundnut', 'sunflower', 'chilli', 'millets', 'pulses'],
    note: 'Hot dryland summers with pockets of canal/borewell irrigation supporting turmeric, groundnut, and sunflower.'
  },
  {
    name: 'Nandyal',
    region: 'Rayalaseema',
    lat: 15.4777, lon: 78.4836,
    defaultSoil: 'black', avgRainfall: 710, avgTemp: 31, humidity: 58,
    seasons: 'Kharif, Rabi',
    crops: ['cotton', 'chilli', 'maize', 'pulses', 'sunflower', 'turmeric'],
    note: 'Fertile black soils in the Kunderu valley favor cotton, chilli, Bengal gram/pulses, maize, and sunflower.'
  },
  {
    name: 'Kurnool',
    region: 'Rayalaseema',
    lat: 15.8281, lon: 78.0373,
    defaultSoil: 'black', avgRainfall: 670, avgTemp: 32, humidity: 54,
    seasons: 'Kharif, Rabi',
    crops: ['cotton', 'chilli', 'sunflower', 'pulses', 'groundnut', 'millets'],
    note: 'Hot semi-arid climate with black and mixed red soils; strong regional focus on cotton, sunflower, pulses, and dryland crops.'
  },
  {
    name: 'Anantapur',
    region: 'Rayalaseema',
    lat: 14.6819, lon: 77.6006,
    defaultSoil: 'red', avgRainfall: 550, avgTemp: 32, humidity: 50,
    seasons: 'Kharif (rainfed), Rabi (protective irrigation)',
    crops: ['groundnut', 'millets', 'pulses', 'sunflower', 'cotton'],
    note: 'One of the lowest-rainfall districts in AP. Moisture conservation, farm ponds, and drought-resilient groundnut/millets are essential.'
  },
  {
    name: 'Sri Sathya Sai',
    region: 'Rayalaseema',
    lat: 14.1650, lon: 77.8109,
    defaultSoil: 'red', avgRainfall: 570, avgTemp: 31, humidity: 52,
    seasons: 'Kharif (rainfed), Rabi',
    crops: ['groundnut', 'millets', 'pulses', 'sunflower', 'maize'],
    note: 'Rainfed red-soil belt closely aligned with groundnut, finger/pearl millet, and red gram intercropping.'
  }
];

window.Scan2Farm.OTHER_STATE_DISTRICTS = {
  'Telangana': ['Warangal', 'Khammam', 'Nalgonda', 'Gadwal', 'Karimnagar', 'Nizamabad'],
  'Karnataka': ['Ballari', 'Raichur', 'Kolar', 'Chikkaballapur', 'Tumakuru', 'Davanagere'],
  'Tamil Nadu': ['Vellore', 'Tiruvallur', 'Kancheepuram', 'Thanjavur', 'Coimbatore'],
  'Odisha': ['Koraput', 'Ganjam', 'Rayagada', 'Puri', 'Cuttack'],
  'Maharashtra': ['Nagpur', 'Solapur', 'Nashik', 'Pune', 'Jalgaon']
};

window.Scan2Farm.getDistrictInfo = function (state, districtName) {
  if (state === 'Andhra Pradesh') {
    return window.Scan2Farm.AP_DISTRICTS.find(function (d) { return d.name === districtName; }) || window.Scan2Farm.AP_DISTRICTS[9]; // Default Guntur
  }
  return {
    name: districtName || state,
    region: state + ' (General Demo Profile)',
    lat: 16.5, lon: 80.6,
    defaultSoil: 'loamy', avgRainfall: 820, avgTemp: 29, humidity: 65,
    seasons: 'Kharif (Jun–Oct), Rabi (Nov–Mar)',
    crops: ['rice', 'maize', 'pulses', 'groundnut', 'cotton'],
    note: 'General demonstration profile outside Andhra Pradesh. Please enter your exact local rainfall, temperature, and soil category for better demo matching.'
  };
};

window.Scan2Farm.getDistrictList = function (state) {
  if (!state) return [];
  if (state === 'Andhra Pradesh') {
    return window.Scan2Farm.AP_DISTRICTS.map(function (d) { return d.name; });
  }
  return window.Scan2Farm.OTHER_STATE_DISTRICTS[state] || [];
};

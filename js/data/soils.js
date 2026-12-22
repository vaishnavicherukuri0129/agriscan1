/**
 * Scan2Farm AI - Soil Categories Reference Data (Demonstration Dataset)
 * Note: Visible soil classification and characteristics are illustrative.
 * Complete fertility analysis requires accredited laboratory soil testing.
 */
window.Scan2Farm = window.Scan2Farm || {};

window.Scan2Farm.SOILS = [
  {
    id: 'sandy',
    name: 'Sandy Soil',
    nameTe: 'ఇసుక నేల (Sandy Soil)',
    image: 'assets/images/soil-sandy.jpg',
    swatch: '#d6b485',
    swatchDark: '#a98253',
    texture: 'Coarse, gritty particles with large air spaces',
    textureTe: 'పెద్ద కణాలు గల గరుకు ఇసుక ఆకృతి',
    drainage: 'Very Fast',
    drainageTe: 'నీరు చాలా త్వరగా ఇంకిపోతుంది',
    waterRetention: 'Low',
    waterRetentionTe: 'తక్కువ తేమ నిల్వ సామర్థ్యం',
    typicalPh: '5.5 – 7.0',
    organicMatter: 'Low',
    nutrientsNote: 'Leaches nitrogen and potassium quickly; benefits from frequent organic compost and split fertilizer doses.',
    characteristics: [
      'Large particles allow rapid drainage and easy root aeration',
      'Warms up quickly in early sowing season',
      'Low water and nutrient holding capacity without mulch or compost',
      'Easy to plough even when moderately dry'
    ],
    characteristicsTe: [
      'నీరు సులభంగా బయటకు పోతుంది మరియు వేర్లకు గాలి బాగా అందుతుంది',
      'తేమ మరియు పోషకాల నిల్వ సామర్థ్యం తక్కువగా ఉంటుంది',
      'సేంద్రియ ఎరువులు మరియు మల్చింగ్ వాడితే మంచి దిగుబడి వస్తుంది'
    ],
    suitableCropIds: ['groundnut', 'millets', 'pulses', 'sunflower', 'maize'],
    explanation: 'Sandy soils appear pale tan to light golden-brown with coarse, granular texture. Adding farmyard manure (FYM) and drip irrigation strongly improves moisture retention.',
    explanationTe: 'ఇసుక నేల లేత గోధుమ రంగులో, గరుకుగా కనిపిస్తుంది. నీరు త్వరగా ఇంకిపోతుంది కాబట్టి బిందు సేద్యం మరియు సేంద్రియ ఎరువులు ఉపయోగించడం మంచిది. వేరుశనగ, చిరుధాన్యాలు మరియు పప్పుధాన్యాలు ఈ నేలకు అనుకూలం.',
    advice: 'Use drip irrigation, mulching, and split nutrient application. Always verify NPK and micronutrients through a soil testing lab.'
  },
  {
    id: 'clay',
    name: 'Clay Soil',
    nameTe: 'బంకమట్టి నేల (Clay Soil)',
    image: 'assets/images/soil-clay.jpg',
    swatch: '#9f6142',
    swatchDark: '#6e3d26',
    texture: 'Fine, smooth, dense particles that stick when wet',
    textureTe: 'సన్నని కణాలు, తడిసినప్పుడు అంటుకునే గట్టి నేల',
    drainage: 'Slow',
    drainageTe: 'నీరు నెమ్మదిగా ఇంకుతుంది',
    waterRetention: 'Very High',
    waterRetentionTe: 'చాలా ఎక్కువ తేమ నిల్వ',
    typicalPh: '6.0 – 8.0',
    organicMatter: 'Moderate to High',
    nutrientsNote: 'Holds minerals and water well, though poorly drained fields may suffer root waterlogging.',
    characteristics: [
      'Very fine particles retain water and dissolved nutrients effectively',
      'Becomes sticky when wet and hard when completely dry',
      'Ideal for water-loving crops like paddy if managed properly',
      'Benefits from raised beds or drainage channels for upland crops'
    ],
    characteristicsTe: [
      'నీటిని మరియు పోషకాలను ఎక్కువ కాలం నిల్వ ఉంచుకుంటుంది',
      'తడిసినప్పుడు జిగటగా, ఎండినప్పుడు గట్టిగా మారుతుంది',
      'వరి వంటి ఎక్కువ నీరు అవసరమయ్యే పంటలకు అనుకూలం'
    ],
    suitableCropIds: ['rice', 'sugarcane', 'cotton', 'turmeric'],
    explanation: 'Clay soils appear dense, smooth, and reddish-brown to brownish with fewer coarse grains. They hold moisture long, which suits paddy and sugarcane when drainage is managed.',
    explanationTe: 'బంకమట్టి నేల సన్నగా, గట్టిగా ఉండి నీటిని ఎక్కువగా నిల్వ చేస్తుంది. వరి, చెరకు, పత్తి వంటి పంటలకు ఇది బాగా ఉపయోగపడుతుంది.',
    advice: 'Avoid heavy waterlogging for dryland crops. Add organic matter and gypsum (only if lab test confirms alkalinity/sodicity) to improve aeration.'
  },
  {
    id: 'loamy',
    name: 'Loamy Soil',
    nameTe: 'ఒండ్రు-లోమీ నేల (Loamy Soil)',
    image: 'assets/images/soil-loamy.jpg',
    swatch: '#6b4c35',
    swatchDark: '#47301f',
    texture: 'Balanced crumbly mix of sand, silt, and clay',
    textureTe: 'ఇసుక, ఒండ్రు, బంకమట్టి సమతుల్యంగా ఉండే గుల్ల నేల',
    drainage: 'Balanced / Good',
    drainageTe: 'సమతుల్య నీటి పారుదల',
    waterRetention: 'Good',
    waterRetentionTe: 'మంచి తేమ నిల్వ సామర్థ్యం',
    typicalPh: '6.0 – 7.5',
    organicMatter: 'High',
    nutrientsNote: 'Generally considered well-balanced for agriculture; still requires periodic lab NPK testing before high-input crops.',
    characteristics: [
      'Soft, dark, crumbly structure easy for roots to penetrate',
      'Balances good drainage with reliable moisture retention',
      'Supports a wide diversity of cereals, vegetables, and cash crops',
      'Usually rich in beneficial soil microbes and organic humus'
    ],
    characteristicsTe: [
      'నీటి పారుదల మరియు తేమ నిల్వ రెండూ సమతుల్యంగా ఉంటాయి',
      'వేర్లు సులభంగా లోతుకు పెరుగుతాయి',
      'చాలా రకాల పంటలకు ఈ నేల అత్యంత అనుకూలంగా ఉంటుంది'
    ],
    suitableCropIds: ['rice', 'maize', 'chilli', 'turmeric', 'sugarcane', 'groundnut', 'pulses', 'sunflower'],
    explanation: 'Loamy soil shows a rich dark-brown, crumbly appearance with balanced grain sizes. It is versatile and supports most Andhra Pradesh food and commercial crops.',
    explanationTe: 'లోమీ నేల ముదురు గోధుమ రంగులో, గుల్లగా ఉండి చాలా సారవంతంగా ఉంటుంది. వరి, మొక్కజొన్న, మిరప, పసుపు, వేరుశనగ వంటి అనేక పంటలకు ఇది ఉత్తమం.',
    advice: 'Maintain soil health through crop rotation with pulses and annual organic compost application. Test soil pH and NPK every 2–3 seasons.'
  },
  {
    id: 'silty',
    name: 'Silty Soil',
    nameTe: 'ఒండ్రు నేల (Silty Soil)',
    image: 'assets/images/soil-silty.jpg',
    swatch: '#9c8f7d',
    swatchDark: '#6f6454',
    texture: 'Fine, silky-soft, flour-like texture found near river deltas',
    textureTe: 'నదీ పరివాహక ప్రాంతాల్లో ఉండే మృదువైన ఒండ్రు ఆకృతి',
    drainage: 'Moderate',
    drainageTe: 'మధ్యస్థ నీటి పారుదల',
    waterRetention: 'High',
    waterRetentionTe: 'అధిక తేమ నిల్వ సామర్థ్యం',
    typicalPh: '6.0 – 7.5',
    organicMatter: 'Moderate to High',
    nutrientsNote: 'Common in Godavari and Krishna delta stretches; naturally fertile but prone to surface crusting if compacted.',
    characteristics: [
      'Smooth, powdery feel when dry and silky when moist',
      'Retains moisture better than sandy soil while draining better than heavy clay',
      'Prone to erosion or surface crusting under heavy rain if uncovered',
      'Supports intensive delta farming and multi-crop rotations'
    ],
    characteristicsTe: [
      'గోదావరి, కృష్ణా డెల్టా ప్రాంతాల్లో కనిపించే మృదువైన సారవంతమైన నేల',
      'తేమను బాగా నిలుపుకుంటుంది మరియు మంచి పోషకాలు కలిగి ఉంటుంది',
      'భారీ వర్షాల్లో నేల కోత తగ్గించడానికి కవర్ పంటలు మంచివి'
    ],
    suitableCropIds: ['rice', 'sugarcane', 'turmeric', 'maize', 'pulses', 'chilli'],
    explanation: 'Silty soils tend to appear soft grayish-brown with a muted, low-saturation powdery finish. They are productive river-basin soils ideal for paddy, turmeric, and pulses.',
    explanationTe: 'ఒండ్రు నేల లేత బూడిద-గోధుమ రంగులో చాలా మృదువుగా ఉంటుంది. వరి, చెరకు, పసుపు మరియు పప్పుధాన్యాలకు ఇది చాలా మంచిది.',
    advice: 'Avoid over-tilling when wet to prevent compaction. Use cover crops or green manure (like sunhemp) between main cropping cycles.'
  },
  {
    id: 'black',
    name: 'Black Soil',
    nameTe: 'నల్లరేగడి నేల (Black Soil)',
    image: 'assets/images/soil-black.jpg',
    swatch: '#3a3532',
    swatchDark: '#1f1c1a',
    texture: 'Deep dark clayey regur soil; swells when wet and cracks when dry',
    textureTe: 'లోతైన నలుపు రంగు, తేమను బాగా పట్టి ఉంచే రేగడి నేల',
    drainage: 'Slow to Moderate',
    drainageTe: 'నెమ్మది నుండి మధ్యస్థ నీటి పారుదల',
    waterRetention: 'Very High',
    waterRetentionTe: 'చాలా ఎక్కువ తేమ నిల్వ',
    typicalPh: '7.0 – 8.5',
    organicMatter: 'Low to Moderate',
    nutrientsNote: 'Typically holds calcium, magnesium, and potassium well, though often low in nitrogen and phosphorus in dryland belts.',
    characteristics: [
      'Iconic "black cotton soil" capable of retaining moisture deep into dry spells',
      'Self-ploughing effect as fine cracks aerate the soil in summer',
      'Very well suited for cotton, chilli, pulses, sunflower, and maize',
      'Requires drainage furrows during intense monsoon rains'
    ],
    characteristicsTe: [
      'తేమను చాలా రోజులు నిలుపుకునే నల్లరేగడి (రేగడ) నేల',
      'పత్తి, మిరప, పప్పుధాన్యాలు, పొద్దుతిరుగుడు పంటలకు ప్రసిద్ధి',
      'భారీ వర్షాల్లో నీరు నిలిచిపోకుండా కాలువలు ఏర్పాటు చేయడం అవసరం'
    ],
    suitableCropIds: ['cotton', 'chilli', 'sunflower', 'pulses', 'maize', 'millets', 'turmeric'],
    explanation: 'Black soils have unmistakable deep charcoal-gray to dark-brown tones with fine blocky clods or cracks. Widely found in Guntur, Prakasam, Kurnool, and Nandyal regions.',
    explanationTe: 'నల్లరేగడి నేల ముదురు నలుపు-బూడిద రంగులో ఉంటుంది. గుంటూరు, ప్రకాశం, కర్నూలు, నంద్యాల ప్రాంతాల్లో ఇది ఎక్కువగా ఉంటుంది. పత్తి, మిరప, కంది/శనగ వంటి పప్పుధాన్యాలకు ఇది అత్యంత అనుకూలం.',
    advice: 'Ensure surface drainage during heavy rains. Lab tests often help identify zinc, nitrogen, or phosphorus supplementation needs.'
  },
  {
    id: 'red',
    name: 'Red Soil',
    nameTe: 'ఎర్ర నేల (Red Soil)',
    image: 'assets/images/soil-red.jpg',
    swatch: '#b85335',
    swatchDark: '#82341e',
    texture: 'Iron-rich terracotta red, porous, crumbly to sandy-loam feel',
    textureTe: 'ఇనుము అధికంగా ఉన్న ఎర్రని, గుల్లని నేల',
    drainage: 'Good to Fast',
    drainageTe: 'మంచి నీటి పారుదల',
    waterRetention: 'Low to Moderate',
    waterRetentionTe: 'తక్కువ నుండి మధ్యస్థ తేమ నిల్వ',
    typicalPh: '5.5 – 6.8',
    organicMatter: 'Low',
    nutrientsNote: 'Iron-oxide gives the distinct red color. Often benefits from organic matter, nitrogen, phosphorus, and lime if acidic.',
    characteristics: [
      'Well-aerated porous structure common across Rayalaseema and North Andhra',
      'Warms easily and allows easy groundnut pegging and root growth',
      'Lower natural moisture retention than black or clay soils',
      'Responds strongly to organic manure, tank silt, and micro-irrigation'
    ],
    characteristicsTe: [
      'రాయలసీమ మరియు ఉత్తరాంధ్ర ప్రాంతాల్లో విస్తృతంగా కనిపించే ఎర్ర నేల',
      'వేరుశనగ, చిరుధాన్యాలు, పప్పుధాన్యాలు, పసుపు పంటలకు అనుకూలం',
      'సేంద్రియ ఎరువులు మరియు బిందు సేద్యం ద్వారా మంచి దిగుబడి పొందవచ్చు'
    ],
    suitableCropIds: ['groundnut', 'millets', 'pulses', 'maize', 'sunflower', 'turmeric', 'chilli'],
    explanation: 'Red soils show a distinctive warm terracotta or rust-red hue due to iron oxides. Very common in Anantapur, Chittoor, Tirupati, Kadapa, and Visakhapatnam.',
    explanationTe: 'ఎర్ర నేల ఇనుము ఆక్సైడ్ వల్ల ఎర్రటి-కాషాయ రంగులో కనిపిస్తుంది. అనంతపురం, చిత్తూరు, తిరుపతి, కడప, విశాఖపట్నం ప్రాంతాల్లో ఎక్కువగా ఉంటుంది. వేరుశనగ మరియు చిరుధాన్యాలకు బాగా సరిపోతుంది.',
    advice: 'Conserve moisture with contour bunding, farm ponds, and drip systems. Add FYM and check pH/micronutrients (like calcium and boron for groundnut).'
  }
];

window.Scan2Farm.getSoilById = function (id) {
  if (!id) return null;
  return window.Scan2Farm.SOILS.find(function (s) { return s.id === id; }) || null;
};

/**
 * Scan2Farm AI - Regional Agricultural Season Calendar Service
 *
 * Identifies the current relevant agricultural season (Kharif, Rabi, Zaid)
 * using BOTH the current date AND the farmer's regional agro-climatic zone
 * and sowing calendar — never by month alone.
 *
 * Reference basis: Regional cropping calendars typical of Andhra Pradesh
 * agro-climatic zones (ANGRAU / seasonal monsoon patterns).
 */
window.Scan2Farm = window.Scan2Farm || {};

(function () {
  const ZONES = {
    northeast_monsoon: {
      id: 'northeast_monsoon',
      districts: ['Nellore', 'Tirupati'],
      labelEn: 'South Coastal / Northeast Monsoon Zone',
      labelTe: 'దక్షిణ కోస్తా / ఈశాన్య రుతుపవన ప్రాంతం',
      windows: [
        {
          season: 'Kharif',
          months: [6, 7, 8, 9],
          sowingEn: 'June – August (Edagaru / Early Kharif)',
          sowingTe: 'జూన్ – ఆగస్టు (తొలి ఖరీఫ్)',
          noteEn: 'Tank and borewell-supported early paddy, groundnut, and sugarcane; main peak rainfall arrives later with the Northeast Monsoon.',
          noteTe: 'చెరువులు, బోర్ల ఆధారిత తొలి వరి, వేరుశనగ, చెరకు. ప్రధాన వర్షాలు అక్టోబర్–డిసెంబర్ ఈశాన్య రుతుపవనాలతో వస్తాయి.'
        },
        {
          season: 'Rabi',
          months: [10, 11, 12, 1, 2],
          sowingEn: 'October – December (Northeast Monsoon / Samba)',
          sowingTe: 'అక్టోబర్ – డిసెంబర్ (ఈశాన్య రుతుపవన / రబీ)',
          noteEn: 'Primary cropping season in Nellore & Tirupati driven by Northeast Monsoon rains (Oct–Dec). Ideal window for paddy, pulses, and groundnut.',
          noteTe: 'నెల్లూరు మరియు తిరుపతి ప్రాంతాలకు అక్టోబర్–డిసెంబర్ ఈశాన్య రుతుపవనాలు ప్రధాన సాగు కాలం. వరి, పప్పుధాన్యాలు, వేరుశనగకు అనుకూలం.'
        },
        {
          season: 'Zaid',
          months: [3, 4, 5],
          sowingEn: 'March – April (Summer / Navarai)',
          sowingTe: 'మార్చి – ఏప్రిల్ (వేసవి / జైద్)',
          noteEn: 'Limited to assured irrigation. Focus on short-duration pulses, groundnut, millets, or green manure before the next monsoon.',
          noteTe: 'నిర్దిష్ట నీటి వసతి ఉన్న పొలాల్లోనే స్వల్పకాలిక పప్పుధాన్యాలు, వేరుశనగ, చిరుధాన్యాలు లేదా పచ్చిరొట్ట పంటలు సాగు చేయండి.'
        }
      ]
    },
    delta: {
      id: 'delta',
      districts: ['Kakinada', 'East Godavari', 'West Godavari', 'Eluru', 'Krishna', 'Guntur', 'Bapatla'],
      labelEn: 'Godavari–Krishna Delta & Canal Belt',
      labelTe: 'గోదావరి–కృష్ణా డెల్టా కాలువ ప్రాంతం',
      windows: [
        {
          season: 'Kharif',
          months: [6, 7, 8, 9, 10],
          sowingEn: 'June – July (Sarva / Canal Release)',
          sowingTe: 'జూన్ – జులై (సార్వా / ఖరీఫ్)',
          noteEn: 'Main canal-irrigated Kharif season (Sarva). Align nursery sowing with official canal water release; watch late-monsoon cyclone drainage.',
          noteTe: 'ప్రధాన కాలువ ఆధారిత ఖరీఫ్ (సార్వా) కాలం. కాలువ నీటి విడుదలను బట్టి నారుమడులు వేయండి. భారీ వర్షాల్లో మురుగునీటి కాలువలు సిద్ధంగా ఉంచండి.'
        },
        {
          season: 'Rabi',
          months: [11, 12, 1, 2],
          sowingEn: 'November – January (Dalwa / Rice-Fallow)',
          sowingTe: 'నవంబర్ – జనవరి (దాళ్వా / వరి మాగాణి)',
          noteEn: 'Second delta crop (Dalwa paddy) in canal-fed lands, or zero-tillage black/green gram in rice-fallow residual moisture fields.',
          noteTe: 'కాలువ నీరు ఉన్న చోట దాళ్వా వరి, తేమ నిల్వ ఉన్న వరి మాగాణి పొలాల్లో మినుము, పెసర సాగుకు ఇది ఉత్తమ సమయం.'
        },
        {
          season: 'Zaid',
          months: [3, 4, 5],
          sowingEn: 'March – May (Summer / Pre-Kharif)',
          sowingTe: 'మార్చి – మే (వేసవి / జైద్)',
          noteEn: 'Summer window for irrigated pulses, sunflower, fodder, or green manure (sunhemp / pillipesara) to restore soil nitrogen before Sarva.',
          noteTe: 'వేసవిలో పచ్చిరొట్ట పంటలు (జనుము, పిల్లిపెసర) వేస్తే సార్వాకు నేల సారం పెరుగుతుంది. నీటి వసతి ఉంటే స్వల్పకాలిక పంటలు వేయవచ్చు.'
        }
      ]
    },
    north_coastal: {
      id: 'north_coastal',
      districts: ['Visakhapatnam', 'Vizianagaram', 'Srikakulam', 'Anakapalli'],
      labelEn: 'North Coastal Andhra Zone',
      labelTe: 'ఉత్తరాంధ్ర కోస్తా ప్రాంతం',
      windows: [
        {
          season: 'Kharif',
          months: [6, 7, 8, 9, 10],
          sowingEn: 'June – August (Southwest Monsoon)',
          sowingTe: 'జూన్ – ఆగస్టు (నైరుతి రుతుపవన ఖరీఫ్)',
          noteEn: 'High Southwest Monsoon rainfall supports paddy in lowlands, sugarcane in river plains, and maize/millets/turmeric in upland tracts.',
          noteTe: 'నైరుతి రుతుపవన వర్షాలు పల్లపు ప్రాంతాల్లో వరి, నదీ తీరాల్లో చెరకు, మెట్ట ప్రాంతాల్లో మొక్కజొన్న, చిరుధాన్యాలు, పసుపుకు అనుకూలం.'
        },
        {
          season: 'Rabi',
          months: [11, 12, 1, 2],
          sowingEn: 'November – December (Post-Monsoon)',
          sowingTe: 'నవంబర్ – డిసెంబర్ (రబీ కాలం)',
          noteEn: 'Use residual moisture for pulses (black/green gram), groundnut, maize, and sunflower after Kharif paddy harvest.',
          noteTe: 'ఖరీఫ్ కోత తర్వాత నేల తేమను వినియోగించి మినుము, పెసర, వేరుశనగ, మొక్కజొన్న, పొద్దుతిరుగుడు సాగు చేయవచ్చు.'
        },
        {
          season: 'Zaid',
          months: [3, 4, 5],
          sowingEn: 'March – May (Summer)',
          sowingTe: 'మార్చి – మే (వేసవి / జైద్)',
          noteEn: 'Suitable only with dependable irrigation. Prefer drought-tolerant short-duration pulses, vegetables, or green manure.',
          noteTe: 'నిర్దిష్ట నీటి వసతి ఉంటేనే సాగు చేయండి. స్వల్పకాలిక పప్పుధాన్యాలు, కూరగాయలు లేదా పచ్చిరొట్ట పంటలు మంచివి.'
        }
      ]
    },
    south_coastal_mixed: {
      id: 'south_coastal_mixed',
      districts: ['Prakasam'],
      labelEn: 'South Coastal Transitional Zone (Prakasam)',
      labelTe: 'ప్రకాశం దక్షిణ కోస్తా పరివర్తన ప్రాంతం',
      windows: [
        {
          season: 'Kharif',
          months: [6, 7, 8, 9],
          sowingEn: 'June – August (Rainfed & Irrigated)',
          sowingTe: 'జూన్ – ఆగస్టు (ఖరీఫ్)',
          noteEn: 'Moderate SW monsoon rains suit cotton, chilli, pulses, and millets. Conserve early rain moisture on black and red soils.',
          noteTe: 'మధ్యస్థ వర్షపాతంతో పత్తి, మిరప, పప్పుధాన్యాలు, చిరుధాన్యాలు అనుకూలం. నల్లరేగడి, ఎర్ర నేలల్లో తేమ సంరక్షణ ముఖ్యం.'
        },
        {
          season: 'Rabi',
          months: [10, 11, 12, 1, 2],
          sowingEn: 'October – December (Key Rainfed Rabi)',
          sowingTe: 'అక్టోబర్ – డిసెంబర్ (ప్రధాన వర్షాధార రబీ)',
          noteEn: 'Rabi is an important season in Prakasam thanks to October–December showers and moisture-retaining black soils — strong window for Bengal gram, pulses, and sunflower.',
          noteTe: 'అక్టోబర్–డిసెంబర్ వర్షాలు మరియు నల్లరేగడి తేమ నిల్వ వల్ల ప్రకాశం జిల్లాలో రబీ చాలా ముఖ్యమైన సాగు కాలం. శనగ, పప్పుధాన్యాలు, పొద్దుతిరుగుడుకు అనుకూలం.'
        },
        {
          season: 'Zaid',
          months: [3, 4, 5],
          sowingEn: 'March – May (Summer)',
          sowingTe: 'మార్చి – మే (వేసవి / జైద్)',
          noteEn: 'Dry heat dominates summer; cultivate only under assured borewell/canal irrigation with mulching or drip.',
          noteTe: 'వేసవిలో ఎండ ఎక్కువగా ఉంటుంది; బిందు సేద్యం, బోర్/కాలువ వసతి ఉన్న పొలాల్లోనే స్వల్పకాలిక పంటలు వేయండి.'
        }
      ]
    },
    rayalaseema: {
      id: 'rayalaseema',
      districts: ['Anantapur', 'Sri Sathya Sai', 'Kurnool', 'Nandyal', 'YSR Kadapa', 'Annamayya', 'Chittoor'],
      labelEn: 'Rayalaseema / Semi-Arid Zone',
      labelTe: 'రాయలసీమ / తక్కువ వర్షపాత ప్రాంతం',
      windows: [
        {
          season: 'Kharif',
          months: [6, 7, 8, 9],
          sowingEn: 'June – July (Monsoon-linked Sowing)',
          sowingTe: 'జూన్ – జులై (తొలకరి / ఖరీఫ్)',
          noteEn: 'Sow groundnut, millets, red gram, or cotton promptly after 40–50 mm soaking rains. Protective drip/sprinkler irrigation helps survive mid-season dry spells.',
          noteTe: 'తొలకరి వర్షాలు (40–50 మి.మీ.) కురిసిన వెంటనే వేరుశనగ, చిరుధాన్యాలు, కంది లేదా పత్తి విత్తండి. మధ్యలో బెట్టకు రక్షక తడి ఉపయోగపడుతుంది.'
        },
        {
          season: 'Rabi',
          months: [10, 11, 12, 1, 2],
          sowingEn: 'October – December (Post-Monsoon)',
          sowingTe: 'అక్టోబర్ – డిసెంబర్ (రబీ కాలం)',
          noteEn: 'Black-soil belts (Kurnool/Nandyal) favor Bengal gram, sunflower, and maize; red-soil tracts favor irrigated groundnut, pulses, and millets.',
          noteTe: 'నల్లరేగడి (కర్నూలు/నంద్యాల) ప్రాంతాల్లో శనగ, పొద్దుతిరుగుడు, మొక్కజొన్న; ఎర్ర నేలల్లో నీటి వసతితో వేరుశనగ, పప్పుధాన్యాలు అనుకూలం.'
        },
        {
          season: 'Zaid',
          months: [3, 4, 5],
          sowingEn: 'March – May (Irrigated Summer Only)',
          sowingTe: 'మార్చి – మే (నీటి వసతి ఉన్న వేసవి పంటలు)',
          noteEn: 'High summer heat and very low rainfall — avoid rainfed sowing. Choose drip-irrigated short-duration pulses, groundnut, or fodder crops if water is assured.',
          noteTe: 'వేసవిలో ఉష్ణోగ్రత ఎక్కువ, వర్షం తక్కువ. వర్షాధార సాగు వద్దు; నీటి వసతి ఉన్నచోట మాత్రమే డ్రిప్ ద్వారా స్వల్పకాలిక పంటలు సాగు చేయండి.'
        }
      ]
    },
    general_india: {
      id: 'general_india',
      districts: [],
      labelEn: 'General India Cropping Calendar',
      labelTe: 'సాధారణ భారత సాగు క్యాలెండర్',
      windows: [
        {
          season: 'Kharif',
          months: [6, 7, 8, 9, 10],
          sowingEn: 'June – July (Monsoon Kharif)',
          sowingTe: 'జూన్ – జులై (ఖరీఫ్ / వర్షాకాలం)',
          noteEn: 'Southwest Monsoon main cropping period. Verify exact sowing dates with your state agricultural university or local KVK.',
          noteTe: 'నైరుతి రుతుపవన ప్రధాన సాగు కాలం. ఖచ్చితమైన విత్తే తేదీలను మీ స్థానిక వ్యవసాయ అధికారి లేదా KVK తో నిర్ధారించుకోండి.'
        },
        {
          season: 'Rabi',
          months: [11, 12, 1, 2],
          sowingEn: 'October – December (Winter Rabi)',
          sowingTe: 'అక్టోబర్ – డిసెంబర్ (రబీ / శీతాకాలం)',
          noteEn: 'Cooler post-monsoon season suited to pulses, oilseeds, maize, and irrigated cereals.',
          noteTe: 'చల్లటి శీతాకాల సాగు కాలం — పప్పుధాన్యాలు, నూనెగింజలు, మొక్కజొన్నకు అనుకూలం.'
        },
        {
          season: 'Zaid',
          months: [3, 4, 5],
          sowingEn: 'March – May (Summer Zaid)',
          sowingTe: 'మార్చి – మే (వేసవి / జైద్)',
          noteEn: 'Short summer season requiring assured irrigation for short-duration crops.',
          noteTe: 'నిర్దిష్ట నీటి వసతి ఉన్న చోట స్వల్పకాలిక వేసవి పంటలకు మాత్రమే అనుకూలం.'
        }
      ]
    }
  };

  const SEASON_LABELS = {
    Kharif: { en: 'Kharif', te: 'ఖరీఫ్ (వర్షాకాలం)' },
    Rabi: { en: 'Rabi', te: 'రబీ (శీతాకాలం)' },
    Zaid: { en: 'Zaid / Summer', te: 'జైద్ (వేసవి కాలం)' }
  };

  function resolveZone(districtName) {
    const clean = String(districtName || '').trim().toLowerCase();
    if (!clean) return ZONES.general_india;
    const keys = Object.keys(ZONES);
    for (let i = 0; i < keys.length; i++) {
      const z = ZONES[keys[i]];
      if (z.districts.some(function (d) { return d.toLowerCase() === clean; })) {
        return z;
      }
    }
    return ZONES.general_india;
  }

  window.Scan2Farm.seasonService = {
    getCurrentSeason: function (locationOrDistrict, dateObj) {
      const now = dateObj instanceof Date ? dateObj : new Date();
      const month = now.getMonth() + 1; // 1..12

      let district = '';
      if (typeof locationOrDistrict === 'string') {
        if (window.Scan2Farm.locationSync) {
          district = window.Scan2Farm.locationSync.parse(locationOrDistrict).district;
        } else {
          district = locationOrDistrict;
        }
      } else if (locationOrDistrict && locationOrDistrict.district) {
        district = locationOrDistrict.district;
      } else if (window.Scan2Farm.locationSync) {
        district = window.Scan2Farm.locationSync.getSavedLocation().district;
      }

      const zone = resolveZone(district);
      const win = zone.windows.find(function (w) { return w.months.indexOf(month) !== -1; }) || zone.windows[0];
      const lbl = SEASON_LABELS[win.season] || { en: win.season, te: win.season };

      const monthNameEn = now.toLocaleString('en-US', { month: 'long' });
      const monthNamesTe = ['జనవరి', 'ఫిబ్రవరి', 'మార్చి', 'ఏప్రిల్', 'మే', 'జూన్', 'జులై', 'ఆగస్టు', 'సెప్టెంబర్', 'అక్టోబర్', 'నవంబర్', 'డిసెంబర్'];
      const monthNameTe = monthNamesTe[month - 1] || monthNameEn;

      return {
        season: win.season,
        labelEn: lbl.en,
        labelTe: lbl.te,
        zoneId: zone.id,
        zoneLabelEn: zone.labelEn,
        zoneLabelTe: zone.labelTe,
        district: district || '',
        month: month,
        monthNameEn: monthNameEn,
        monthNameTe: monthNameTe,
        sowingEn: win.sowingEn,
        sowingTe: win.sowingTe,
        noteEn: win.noteEn,
        noteTe: win.noteTe,
        allWindows: zone.windows.map(function (w) {
          const sl = SEASON_LABELS[w.season] || { en: w.season, te: w.season };
          return {
            season: w.season,
            labelEn: sl.en,
            labelTe: sl.te,
            sowingEn: w.sowingEn,
            sowingTe: w.sowingTe,
            isActive: w.season === win.season
          };
        })
      };
    }
  };
})();

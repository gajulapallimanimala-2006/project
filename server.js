const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '50mb' }));

// Serve static files from current directory
app.use(express.static(__dirname));

// Configure Gemini API with your key
const GEMINI_API_KEY = "AIzaSyBKkiF9rrccFQwfWOp0g8yJ-E7oTsKc0-w";
let genAI;

try {
  if (GEMINI_API_KEY) {
    genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
    console.log("Gemini AI initialized successfully");
  } else {
    console.log("Using fallback responses - No Gemini API key provided");
  }
} catch (error) {
  console.log("Gemini AI initialization failed, using fallback responses");
}

// Fallback responses for when API is not available
const fallbackResponses = {
  en: {
    welcome: "Hello! I'm your Agro-GPT assistant. I can help you with crop advice, soil analysis, pest control, market prices, and farming best practices. How can I assist you today?",
    soil_analysis: "Based on typical soil conditions in your region:\n\n1. Soil Type: Loam\n2. pH Level: 6.2-6.8 (Slightly acidic to neutral)\n3. Organic Matter: Medium\n4. Recommendations:\n   - Add organic compost (2-3 tons per acre)\n   - Use balanced NPK fertilizer\n   - Practice crop rotation\n   - Consider cover cropping\n5. Suitable Crops: Rice, Wheat, Vegetables, Legumes",
    pest_control: "For common agricultural pests:\n\n1. Aphids: Use neem oil spray or introduce ladybugs\n2. Cutworms: Apply biological controls like Bacillus thuringiensis\n3. Whiteflies: Use yellow sticky traps\n4. Spider Mites: Increase humidity and use miticides\n5. Prevention: Regular monitoring, proper spacing, and organic methods",
    crop_advice: "Based on current season:\n\nKharif Season (June-October):\n- Rice, Maize, Cotton, Soybean\n- Ensure proper irrigation\n- Monitor for pests regularly\n\nRabi Season (November-April):\n- Wheat, Barley, Mustard, Chickpea\n- Focus on soil moisture conservation\n- Apply fertilizers at right growth stages"
  },
  te: {
    welcome: "నమస్కారం! నేను మీ Agro-GPT అసిస్టెంట్. పంటల సలహాలు, నేల విశ్లేషణ, పురుగు నియంత్రణ, మార్కెట్ ధరలు మరియు వ్యవసాయ ఉత్తమ పద్ధతులలో నేను మీకు సహాయం చేయగలను. ఈరోజు నేను మీకు ఎలా సహాయపడగలను?",
    soil_analysis: "మీ ప్రాంతంలో సాధారణ నేల పరిస్థితుల ఆధారంగా:\n\n1. నేల రకం: లోమ్\n2. pH స్థాయి: 6.2-6.8 (స్వల్ప ఆమ్లం నుండి తటస్థ)\n3. సేంద్రీయ పదార్థం: మధ్యస్థం\n4. సిఫార్సులు:\n   - సేంద్రీయ కంపోస్ట్ జోడించండి (ఎకరానికి 2-3 టన్నులు)\n   - సమతుల్య NPK ఎరువును ఉపయోగించండి\n   - పంట భ్రమణం అభ్యసించండి\n   - కవర్ క్రాపింగ్ పరిగణించండి\n5. అనుకూలమైన పంటలు: బియ్యం, గోధుమ, కూరగాయలు, పప్పుధాన్యాలు",
    pest_control: "సాధారణ వ్యవసాయ పురుగుల కోసం:\n\n1. ఆపిడ్స్: నీం ఆయిల్ స్ప్రే ఉపయోగించండి లేదా లేడీబగ్స్ను పరిచయం చేయండి\n2. కట్వర్మ్స్: బాసిల్లస్ థురింజియెన్సిస్ వంటి జీవ నియంత్రణలను వర్తించండి\n3. వైట్ఫ్లైస్: పసుపు స్టికీ ట్రాప్స్ ఉపయోగించండి\n4. స్పైడర్ మైట్స్: తేమను పెంచండి మరియు మైటిసైడ్లను ఉపయోగించండి\n5. నివారణ: క్రమం తప్పకుండా పర్యవేక్షణ, సరైన అంతరం మరియు సేంద్రీయ పద్ధతులు",
    crop_advice: "ప్రస్తుత సీజన్ ఆధారంగా:\n\nఖరీఫ్ సీజన్ (జూన్-అక్టోబర్):\n- బియ్యం, మొక్కజొన్న, పత్తి, సోయాబీన్\n- సరైన నీటిపారుదల నిర్ధారించండి\n- పురుగుల కోసం క్రమం తప్పకుండా పర్యవేక్షించండి\n\nరబీ సీజన్ (నవంబర్-ఏప్రిల్):\n- గోధుమ, బార్లీ, ఆవాలు, చనకలు\n- నేల తేమ సంరక్షణపై దృష్టి పెట్టండి\n- సరైన వృద్ధి దశలలో ఎరువులను వర్తించండి"
  },
  hi: {
    welcome: "नमस्ते! मैं आपका Agro-GPT सहायक हूं। मैं आपकी फसल सलाह, मिट्टी विश्लेषण, कीट नियंत्रण, बाजार मूल्य और कृषि सर्वोत्तम प्रथाओं में मदद कर सकता हूं। आज मैं आपकी कैसे सहायता कर सकता हूं?",
    soil_analysis: "आपके क्षेत्र में सामान्य मिट्टी की स्थिति के आधार पर:\n\n1. मिट्टी का प्रकार: दोमट\n2. पीएच स्तर: 6.2-6.8 (थोड़ा अम्लीय से तटस्थ)\n3. कार्बनिक पदार्थ: मध्यम\n4. सिफारिशें:\n   - कार्बनिक खाद डालें (प्रति एकड़ 2-3 टन)\n   - संतुलित एनपीके उर्वरक का उपयोग करें\n   - फसल चक्रण का अभ्यास करें\n   - कवर क्रॉपिंग पर विचार करें\n5. उपयुक्त फसलें: चावल, गेहूं, सब्जियां, फलियां",
    pest_control: "सामान्य कृषि कीटों के लिए:\n\n1. एफिड्स: नीम के तेल का स्प्रे या लेडीबग्स का परिचय दें\n2. कटवर्म्स: बैसिलस थुरिंजिएन्सिस जैसे जैविक नियंत्रण लगाएं\n3. व्हाइटफ्लाइज: पीले चिपचिपे जाल का उपयोग करें\n4. स्पाइडर माइट्स: आर्द्रता बढ़ाएं और माइटिसाइड्स का उपयोग करें\n5. रोकथाम: नियमित निगरानी, उचित रिक्ति और जैविक तरीके",
    crop_advice: "वर्तमान मौसम के आधार पर:\n\nखरीफ सीजन (जून-अक्टूबर):\n- चावल, मक्का, कपास, सोयाबीन\n- उचित सिंचाई सुनिश्चित करें\n- कीटों के लिए नियमित रूप से निगरानी करें\n\nरबी सीजन (नवंबर-अप्रैल):\n- गेहूं, जौ, सरसों, चना\n- मिट्टी की नमी संरक्षण पर ध्यान दें\n- सही विकास चरणों में उर्वरक लगाएं"
  },
  ta: {
    welcome: "வணக்கம்! நான் உங்கள் Agro-GPT உதவியாளர். பயிர் ஆலோசனை, மண் பகுப்பாய்வு, பூச்சி கட்டுப்பாடு, சந்தை விலைகள் மற்றும் விவசாய சிறந்த நடைமுறைகளில் நான் உங்களுக்கு உதவ முடியும். இன்று நான் உங்களுக்கு எவ்வாறு உதவ முடியும்?",
    soil_analysis: "உங்கள் பிராந்தியத்தில் உள்ள பொதுவான மண் நிலைமைகளின் அடிப்படையில்:\n\n1. மண் வகை: களிமண்\n2. pH அளவு: 6.2-6.8 (சிறிது அமிலம் முதல் நடுநிலை வரை)\n3. கரிமப் பொருள்: நடுத்தரம்\n4. பரிந்துரைகள்:\n   - கரிம உரம் சேர்க்கவும் (ஒரு ஏக்கருக்கு 2-3 டன்)\n   - சமநிலை NPK உரத்தைப் பயன்படுத்தவும்\n   - பயிர் சுழற்சியைப் பயிற்சி செய்யுங்கள்\n   - கவர் கிராப்பிங்கைக் கருத்தில் கொள்ளுங்கள்\n5. பொருத்தமான பயிர்கள்: நெல், கோதுமை, காய்கறிகள், பருப்பு வகைகள்",
    pest_control: "பொதுவான விவசாய பூச்சிகளுக்கு:\n\n1. அஃபிட்ஸ்: வேப்ப எண்ணெய் தெளிப்பு பயன்படுத்தவும் அல்லது லேடிபக்குகளை அறிமுகப்படுத்தவும்\n2. கட்வார்ம்ஸ்: பேசில்லஸ் துரிஞ்சியன்சிஸ் போன்ற உயிரியல் கட்டுப்பாடுகளைப் பயன்படுத்தவும்\n3. வைட்ஃப்ளைஸ்: மஞ்சள் ஒட்டும் பொறிகளைப் பயன்படுத்தவும்\n4. சிலந்தி மைட்டுகள்: ஈரப்பதத்தை அதிகரிக்கவும் மற்றும் மைட்டிசைடுகளைப் பயன்படுத்தவும்\n5. தடுப்பு: வழக்கமான கண்காணிப்பு, சரியான இடைவெளி மற்றும் கரிம முறைகள்",
    crop_advice: "தற்போதைய பருவத்தின் அடிப்படையில்:\n\nகரிப் பருவம் (ஜூன்-அக்டோபர்):\n- நெல், சோளம், பருத்தி, சோயாபீன்\n- சரியான பாசனம் உறுதி செய்யுங்கள்\n- பூச்சிகளுக்கு வழக்கமாக கண்காணிக்கவும்\n\nரபி பருவம் (நவம்பர்-ஏப்ரல்):\n- கோதுமை, பார்லி, கடுகு, கொண்டைக்கடலை\n- மண்ணின் ஈரப்பதம் பாதுகாப்பில் கவனம் செலுத்துங்கள்\n- சரியான வளர்ச்சி நிலைகளில் உரங்களைப் பயன்படுத்துங்கள்"
  }
};

// Routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Enhanced Chat endpoint with Gemini AI
app.post('/chat', async (req, res) => {
    try {
        const { message, language = 'en' } = req.body;
        
        if (!message) {
            return res.status(400).json({
                success: false,
                error: 'Message is required'
            });
        }

        let responseText = '';
        
        // Use Gemini API
        if (genAI) {
            try {
                const prompt = `
                You are Agro-GPT, an AI agriculture assistant. Provide helpful, accurate information about farming, 
                crops, soil health, pest control, weather, market prices, and agricultural best practices.
                
                User Question: ${message}
                Language: ${language}
                
                Please provide a helpful response focused on practical farming advice in the requested language.
                Keep it concise and actionable.
                `;
                
                const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
                const result = await model.generateContent(prompt);
                const response = await result.response;
                responseText = response.text();
            } catch (apiError) {
                console.log('Gemini API failed, using fallback:', apiError.message);
                responseText = getFallbackResponse(message, language);
            }
        } else {
            // Use fallback responses
            responseText = getFallbackResponse(message, language);
        }
        
        return res.json({
            success: true,
            response: responseText
        });
        
    } catch (error) {
        console.error('Error in chat endpoint:', error);
        const lang = req.body.language || 'en';
        return res.json({
            success: true,
            response: fallbackResponses[lang]?.welcome || fallbackResponses.en.welcome
        });
    }
});

// Helper function for fallback responses
function getFallbackResponse(message, language) {
    const lang = language || 'en';
    const lowerMessage = message.toLowerCase();
    
    if (lowerMessage.includes('soil') || lowerMessage.includes('earth') || lowerMessage.includes('land') || 
        lowerMessage.includes('నేల') || lowerMessage.includes('मिट्टी') || lowerMessage.includes('மண்')) {
        return fallbackResponses[lang]?.soil_analysis || fallbackResponses.en.soil_analysis;
    }
    
    if (lowerMessage.includes('pest') || lowerMessage.includes('insect') || lowerMessage.includes('bug') ||
        lowerMessage.includes('పురుగు') || lowerMessage.includes('कीट') || lowerMessage.includes('பூச்சி')) {
        return fallbackResponses[lang]?.pest_control || fallbackResponses.en.pest_control;
    }
    
    if (lowerMessage.includes('crop') || lowerMessage.includes('plant') || lowerMessage.includes('harvest') ||
        lowerMessage.includes('పంట') || lowerMessage.includes('फसल') || lowerMessage.includes('பயிர்')) {
        return fallbackResponses[lang]?.crop_advice || fallbackResponses.en.crop_advice;
    }
    
    if (lowerMessage.includes('weather') || lowerMessage.includes('rain') || lowerMessage.includes('temperature') ||
        lowerMessage.includes('వాతావరణం') || lowerMessage.includes('मौसम') || lowerMessage.includes('வானிலை')) {
        return `Based on current seasonal patterns:\n\n- Temperature: 25-32°C\n- Expected rainfall: Moderate\n- Humidity: 60-80%\n- Farming advice: Good conditions for most crops. Monitor water requirements.`;
    }
    
    if (lowerMessage.includes('price') || lowerMessage.includes('market') || lowerMessage.includes('cost') ||
        lowerMessage.includes('ధర') || lowerMessage.includes('मूल्य') || lowerMessage.includes('விலை')) {
        return `Current market trends:\n\n- Wheat: ₹2,100-2,300 per quintal\n- Rice: ₹3,000-3,500 per quintal\n- Maize: ₹1,800-2,000 per quintal\n- Cotton: ₹6,500-7,000 per quintal\n\nPrices may vary by region and quality.`;
    }
    
    return fallbackResponses[lang]?.welcome || fallbackResponses.en.welcome;
}

// Soil analysis endpoint with Gemini AI
app.post('/analyze_soil', async (req, res) => {
    try {
        const { description, location = '', language = 'en' } = req.body;
        
        if (!description) {
            return res.status(400).json({
                success: false,
                error: 'Soil description is required'
            });
        }

        let analysis = '';
        const lang = language || 'en';
        
        if (genAI) {
            try {
                const prompt = `
                As an agricultural soil scientist, analyze this soil information and provide recommendations:
                
                Location: ${location}
                Soil Description: ${description}
                Language: ${language}
                
                Provide in ${language}:
                1. Soil type identification
                2. Nutrient analysis
                3. pH level assessment  
                4. Organic matter content
                5. Recommended crops
                6. Fertilizer recommendations
                7. Soil improvement techniques
                8. Water management advice
                
                Make it structured and practical.
                `;
                
                const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
                const result = await model.generateContent(prompt);
                const response = await result.response;
                analysis = response.text();
            } catch (apiError) {
                console.log('Gemini API failed for soil analysis');
                analysis = fallbackResponses[lang]?.soil_analysis || fallbackResponses.en.soil_analysis;
            }
        } else {
            analysis = fallbackResponses[lang]?.soil_analysis || fallbackResponses.en.soil_analysis;
        }
        
        return res.json({
            success: true,
            analysis: analysis
        });
        
    } catch (error) {
        console.error('Error in soil analysis endpoint:', error);
        const lang = req.body.language || 'en';
        return res.json({
            success: true,
            analysis: fallbackResponses[lang]?.soil_analysis || fallbackResponses.en.soil_analysis
        });
    }
});

// NEW FEATURES

// Crop Disease Identification
app.post('/identify_disease', async (req, res) => {
    try {
        const { symptoms, crop_type, language = 'en' } = req.body;
        
        if (!symptoms) {
            return res.status(400).json({
                success: false,
                error: 'Symptoms description is required'
            });
        }

        let diagnosis = '';
        const lang = language || 'en';
        
        if (genAI) {
            try {
                const prompt = `
                As a plant pathologist, identify the crop disease and provide treatment recommendations:
                
                Crop Type: ${crop_type || 'Not specified'}
                Symptoms: ${symptoms}
                Language: ${language}
                
                Provide in ${language}:
                1. Disease identification
                2. Causes
                3. Treatment options
                4. Prevention methods
                5. Recommended products
                
                Make it practical for farmers.
                `;
                
                const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
                const result = await model.generateContent(prompt);
                const response = await result.response;
                diagnosis = response.text();
            } catch (apiError) {
                diagnosis = getFallbackDiseaseResponse(symptoms, lang);
            }
        } else {
            diagnosis = getFallbackDiseaseResponse(symptoms, lang);
        }
        
        return res.json({
            success: true,
            diagnosis: diagnosis
        });
        
    } catch (error) {
        console.error('Error in disease identification:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

function getFallbackDiseaseResponse(symptoms, language) {
    const commonDiseases = {
        en: `Based on common symptoms:\n\nPossible Issues:\n1. Yellow leaves: Nutrient deficiency or overwatering\n2. Spots on leaves: Fungal infection\n3. Wilting: Root rot or water stress\n4. Stunted growth: Poor soil or pests\n\nGeneral Recommendations:\n- Improve soil drainage\n- Use balanced fertilizer\n- Apply appropriate fungicides\n- Ensure proper spacing between plants`,
        te: `సాధారణ లక్షణాల ఆధారంగా:\n\nసాధ్యమయ్యే సమస్యలు:\n1. పసుపు రంగు ఆకులు: పోషకాల లోపం లేదా అధిక నీటిపారుదల\n2. ఆకులపై చుక్కలు: ఫంగస్ సోకిన\n3. వాడిపోవడం: వేరు కుళ్ళిపోవడం లేదా నీటి ఒత్తిడి\n4. నిలిచిపోయిన వృద్ధి: చెత్త నేల లేదా పురుగులు\n\nసాధారణ సిఫార్సులు:\n- నేల నీరు బయటకు వెళ్లే విధానాన్ని మెరుగుపరచండి\n- సమతుల్య ఎరువును ఉపయోగించండి\n- తగిన ఫంగిసైడ్లను వర్తించండి\n- మొక్కల మధ్య సరైన అంతరం ఉండేలా చూసుకోండి`,
        hi: `सामान्य लक्षणों के आधार पर:\n\nसंभावित समस्याएं:\n1. पीली पत्तियां: पोषक तत्वों की कमी या अधिक पानी\n2. पत्तियों पर धब्बे: फंगल संक्रमण\n3. मुरझाना: जड़ सड़न या पानी का तनाव\n4. अवरुद्ध विकास: खराब मिट्टी या कीट\n\nसामान्य सिफारिशें:\n- मिट्टी की जल निकासी में सुधार करें\n- संतुलित उर्वरक का उपयोग करें\n- उपयुक्त कवकनाशी लगाएं\n- पौधों के बीच उचित रिक्ति सुनिश्चित करें`,
        ta: `பொதுவான அறிகுறிகளின் அடிப்படையில்:\n\nசாத்தியமான சிக்கல்கள்:\n1. மஞ்சள் இலைகள்: ஊட்டச்சத்து குறைபாடு அல்லது அதிக நீர்ப்பாசனம்\n2. இலைகளில் புள்ளிகள்: பூஞ்சை தொற்று\n3. வாடுதல்: வேர் அழுகல் அல்லது நீர் அழுத்தம்\n4. வளர்ச்சி தடைபட்டது: மோசமான மண் அல்லது பூச்சிகள்\n\nபொது பரிந்துரைகள்:\n- மண் வடிகால் மேம்படுத்த\n- சமநிலை உரம் பயன்படுத்த\n- பொருத்தமான பூஞ்சைக்கொல்லிகள் பயன்படுத்த\n- தாவரங்களுக்கு இடையே சரியான இடைவெளி உறுதி`
    };
    
    return commonDiseases[language] || commonDiseases.en;
}

// Fertilizer Calculator
app.post('/calculate_fertilizer', (req, res) => {
    try {
        const { crop_type, area, soil_type, current_yield, target_yield, language = 'en' } = req.body;
        
        // Simple fertilizer calculation based on crop type and area
        const recommendations = calculateFertilizer(crop_type, area, soil_type, current_yield, target_yield, language);
        
        return res.json({
            success: true,
            recommendations: recommendations
        });
        
    } catch (error) {
        console.error('Error in fertilizer calculation:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

function calculateFertilizer(crop_type, area, soil_type, current_yield, target_yield, language) {
    const cropData = {
        'rice': { N: 120, P: 60, K: 60 },
        'wheat': { N: 100, P: 50, K: 50 },
        'maize': { N: 80, P: 40, K: 40 },
        'cotton': { N: 60, P: 30, K: 30 },
        'vegetables': { N: 50, P: 25, K: 25 }
    };
    
    const crop = crop_type?.toLowerCase() || 'rice';
    const baseData = cropData[crop] || cropData.rice;
    const areaValue = parseFloat(area) || 1;
    
    const N = baseData.N * areaValue;
    const P = baseData.P * areaValue;
    const K = baseData.K * areaValue;
    
    const responses = {
        en: `Fertilizer Recommendations for ${crop} (${area} acres):\n\n- Nitrogen (N): ${N} kg\n- Phosphorus (P): ${P} kg  \n- Potassium (K): ${K} kg\n\nApplication Schedule:\n- Basal: 50% N, 100% P, 100% K\n- Top Dressing: 25% N at 30 days\n- Final: 25% N at 60 days`,
        te: `${crop} కోసం ఎరువు సిఫార్సులు (${area} ఎకరాలు):\n\n- నైట్రోజన్ (N): ${N} kg\n- భాస్వరం (P): ${P} kg\n- పొటాషియం (K): ${K} kg\n\nఅప్లికేషన్ షెడ్యూల్:\n- బేసల్: 50% N, 100% P, 100% K\n- టాప్ డ్రెస్సింగ్: 30 రోజులకు 25% N\n- ఫైనల్: 60 రోజులకు 25% N`,
        hi: `${crop} के लिए उर्वरक सिफारिशें (${area} एकड़):\n\n- नाइट्रोजन (N): ${N} kg\n- फास्फोरस (P): ${P} kg\n- पोटेशियम (K): ${K} kg\n\nआवेदन कार्यक्रम:\n- बेसल: 50% N, 100% P, 100% K\n- टॉप ड्रेसिंग: 30 दिनों पर 25% N\n- अंतिम: 60 दिनों पर 25% N`,
        ta: `${crop} க்கான உர பரிந்துரைகள் (${area} ஏக்கர்):\n\n- நைட்ரஜன் (N): ${N} kg\n- பாஸ்பரஸ் (P): ${P} kg\n- பொட்டாசியம் (K): ${K} kg\n\nபயன்பாடு அட்டவணை:\n- அடிப்படை: 50% N, 100% P, 100% K\n- மேல் உரமிடுதல்: 30 நாட்களில் 25% N\n- இறுதி: 60 நாட்களில் 25% N`
    };
    
    return responses[language] || responses.en;
}

// Irrigation Scheduler
app.post('/irrigation_schedule', (req, res) => {
    try {
        const { crop_type, soil_type, season, rainfall, language = 'en' } = req.body;
        
        const schedule = generateIrrigationSchedule(crop_type, soil_type, season, rainfall, language);
        
        return res.json({
            success: true,
            schedule: schedule
        });
        
    } catch (error) {
        console.error('Error in irrigation schedule:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

function generateIrrigationSchedule(crop_type, soil_type, season, rainfall, language) {
    const crop = crop_type?.toLowerCase() || 'rice';
    const soil = soil_type?.toLowerCase() || 'loam';
    
    const responses = {
        en: `Irrigation Schedule for ${crop}:\n\n- Frequency: Every 5-7 days\n- Duration: 2-3 hours per session\n- Best Time: Early morning or late evening\n- Water Requirement: 500-700 mm per season\n- Method: Drip irrigation recommended\n\nAdjust based on rainfall and soil moisture.`,
        te: `${crop} కోసం నీటిపారుదల షెడ్యూల్:\n\n- ఫ్రీక్వెన్సీ: ప్రతి 5-7 రోజులకు\n- వ్యవధి: సెషన్కు 2-3 గంటలు\n- ఉత్తమ సమయం: ఉదయం తొలి లేదా సాయంత్రం\n- నీటి అవసరం: సీజన్కు 500-700 mm\n- పద్ధతి: డ్రిప్ ఇరిగేషన్ సిఫార్సు చేయబడింది\n\nవర్షపాతం మరియు నేల తేమ ఆధారంగా సర్దుబాటు చేయండి.`,
        hi: `${crop} के लिए सिंचाई कार्यक्रम:\n\n- आवृत्ति: हर 5-7 दिन\n- अवधि: प्रति सत्र 2-3 घंटे\n- सर्वोत्तम समय: सुबह जल्दी या शाम देर से\n- पानी की आवश्यकता: प्रति सीजन 500-700 मिमी\n- विधि: ड्रिप सिंचाई की सिफारिश की\n\nवर्षा और मिट्टी की नमी के आधार पर समायोजित करें।`,
        ta: `${crop} க்கான பாசன அட்டவணை:\n\n- அதிர்வெண்: ஒவ்வொரு 5-7 நாட்களுக்கும்\n- காலம்: ஒரு அமர்வுக்கு 2-3 மணி நேரம்\n- சிறந்த நேரம்: அதிகாலை அல்லது மாலை\n- தண்ணீர் தேவை: ஒரு பருவத்திற்கு 500-700 மிமீ\n- முறை: சொட்டு நீர்ப்பாசனம் பரிந்துரைக்கப்படுகிறது\n\nமழைப்பொழிவு மற்றும் மண்ணின் ஈரப்பதத்தின் அடிப்படையில் சரிசெய்யவும்.`
    };
    
    return responses[language] || responses.en;
}

// NEW FEATURE: Crop Rotation Planner
app.post('/crop_rotation_plan', async (req, res) => {
    try {
        const { current_crop, soil_type, season, location, language = 'en' } = req.body;
        
        let rotationPlan = '';
        const lang = language || 'en';
        
        if (genAI) {
            try {
                const prompt = `
                As an agricultural expert, provide a crop rotation plan:
                
                Current Crop: ${current_crop || 'Not specified'}
                Soil Type: ${soil_type || 'Not specified'}
                Season: ${season || 'Not specified'}
                Location: ${location || 'Not specified'}
                Language: ${language}
                
                Provide in ${language}:
                1. Next recommended crops
                2. Rotation benefits
                3. Soil improvement suggestions
                4. Timeline for rotation
                5. Expected outcomes
                
                Make it practical for farmers.
                `;
                
                const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
                const result = await model.generateContent(prompt);
                const response = await result.response;
                rotationPlan = response.text();
            } catch (apiError) {
                rotationPlan = getFallbackRotationPlan(current_crop, lang);
            }
        } else {
            rotationPlan = getFallbackRotationPlan(current_crop, lang);
        }
        
        return res.json({
            success: true,
            rotation_plan: rotationPlan
        });
        
    } catch (error) {
        console.error('Error in crop rotation plan:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

function getFallbackRotationPlan(current_crop, language) {
    const rotationPlans = {
        en: `Crop Rotation Plan for ${current_crop || 'your farm'}:\n\nRecommended Rotation:\n1. Legumes (beans, peas) - Fix nitrogen in soil\n2. Leafy vegetables - Use accumulated nitrogen\n3. Root vegetables - Break up soil\n4. Grains - Complete the cycle\n\nBenefits:\n- Improves soil fertility\n- Reduces pests and diseases\n- Better nutrient utilization\n- Higher yields`,
        te: `${current_crop || 'మీ పొలం'} కోసం పంట భ్రమణ ప్రణాళిక:\n\nసిఫార్సు చేయబడిన భ్రమణం:\n1. పప్పుధాన్యాలు (బీన్స్, పెసర) - నేలలో నత్రజనిని స్థిరపరుస్తాయి\n2. ఆకు కూరలు - సంచిత నత్రజనిని ఉపయోగించుకోండి\n3. రూట్ కూరలు - నేలను విచ్ఛిన్నం చేయండి\n4. ధాన్యాలు - చక్రాన్ని పూర్తి చేయండి\n\nప్రయోజనాలు:\n- నేల సారాన్ని మెరుగుపరుస్తుంది\n- పురుగులు మరియు వ్యాధులను తగ్గిస్తుంది\n- మెరుగైన పోషకాల వినియోగం\n- అధిక దిగుబడులు`,
        hi: `${current_crop || 'आपके खेत'} के लिए फसल चक्र योजना:\n\nअनुशंसित रोटेशन:\n1. फलियां (बीन्स, मटर) - मिट्टी में नाइट्रोजन स्थिर करें\n2. पत्तेदार सब्जियां - संचित नाइट्रोजन का उपयोग करें\n3. जड़ वाली सब्जियां - मिट्टी को तोड़ें\n4. अनाज - चक्र पूरा करें\n\nलाभ:\n- मिट्टी की उर्वरता में सुधार\n- कीटों और बीमारियों को कम करता है\n- बेहतर पोषक तत्व उपयोग\n- उच्च उपज`,
        ta: `${current_crop || 'உங்கள் பண்ணை'}க்கான பயிர் சுழற்சி திட்டம்:\n\nபரிந்துரைக்கப்பட்ட சுழற்சி:\n1. பருப்பு வகைகள் (பீன்ஸ், பட்டாணி) - மண்ணில் நைட்ரஜனை நிலைநிறுத்துகின்றன\n2. இலை காய்கறிகள் - திரட்டப்பட்ட நைட்ரஜனைப் பயன்படுத்தவும்\n3. வேர் காய்கறிகள் - மண்ணை உடைக்கவும்\n4. தானியங்கள் - சுழற்சியை முடிக்கவும்\n\nநன்மைகள்:\n- மண் வளத்தை மேம்படுத்துகிறது\n- பூச்சிகள் மற்றும் நோய்களை குறைக்கிறது\n- சிறந்த ஊட்டச்சத்து பயன்பாடு\n- அதிக மகசூல்`
    };
    
    return rotationPlans[language] || rotationPlans.en;
}

// NEW FEATURE: Market Price Predictor
app.post('/market_predictions', async (req, res) => {
    try {
        const { crop, location, language = 'en' } = req.body;
        
        let predictions = '';
        const lang = language || 'en';
        
        if (genAI) {
            try {
                const prompt = `
                As an agricultural market analyst, provide price predictions and market insights:
                
                Crop: ${crop || 'Not specified'}
                Location: ${location || 'Not specified'}
                Language: ${language}
                
                Provide in ${language}:
                1. Current market trends
                2. Price predictions for next 3 months
                3. Best time to sell
                4. Market demand analysis
                5. Storage and selling recommendations
                
                Make it practical for farmers.
                `;
                
                const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
                const result = await model.generateContent(prompt);
                const response = await result.response;
                predictions = response.text();
            } catch (apiError) {
                predictions = getFallbackMarketPredictions(crop, lang);
            }
        } else {
            predictions = getFallbackMarketPredictions(crop, lang);
        }
        
        return res.json({
            success: true,
            predictions: predictions
        });
        
    } catch (error) {
        console.error('Error in market predictions:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

function getFallbackMarketPredictions(crop, language) {
    const marketPredictions = {
        en: `Market Analysis for ${crop || 'agricultural products'}:\n\nCurrent Trends:\n- Prices stable with slight upward trend\n- Good demand in urban markets\n- Export opportunities increasing\n\nPrice Predictions (Next 3 Months):\n- Month 1: Stable prices\n- Month 2: 5-10% increase expected\n- Month 3: Peak season, best prices\n\nRecommendations:\n- Consider staggered selling\n- Monitor government procurement prices\n- Explore direct market linkages`,
        te: `${crop || 'వ్యవసాయ ఉత్పత్తుల'} కోసం మార్కెట్ విశ్లేషణ:\n\nప్రస్తుత ధోరణులు:\n- ధరలు స్థిరంగా ఉన్నాయి, స్వల్ప పెరుగుదల ధోరణి\n- నగర మార్కెట్లలో మంచి డిమాండ్\n- ఎగుమతి అవకాశాలు పెరుగుతున్నాయి\n\nధర అంచనాలు (తదుపరి 3 నెలలు):\n- నెల 1: స్థిరమైన ధరలు\n- నెల 2: 5-10% పెరుగుదల అంచనా\n- నెల 3: పీక్ సీజన్, ఉత్తమ ధరలు\n\nసిఫార్సులు:\n- స్టాగర్డ్ సెల్లింగ్ పరిగణించండి\n- ప్రభుత్వ-procurement ధరలను పర్యవేక్షించండి\n- డైరెక్ట్ మార్కెట్ లింకేజ్లను అన్వేషించండి`,
        hi: `${crop || 'कृषि उत्पादों'} के लिए बाजार विश्लेषण:\n\nवर्तमान रुझान:\n- कीमतें स्थिर, मामूली ऊपरी रुझान\n- शहरी बाजारों में अच्छी मांग\n- निर्यात के अवसर बढ़ रहे हैं\n\nमूल्य भविष्यवाणी (अगले 3 महीने):\n- महीना 1: स्थिर कीमतें\n- महीना 2: 5-10% वृद्धि की उम्मीद\n- महीना 3: चरम मौसम, सर्वोत्तम कीमतें\n\nसिफारिशें:\n- क्रमिक बिक्री पर विचार करें\n- सरकारी खरीद मूल्यों की निगरानी करें\n- सीधे बाजार संबंधों का पता लगाएं`,
        ta: `${crop || 'விவசாய பொருட்கள்'}க்கான சந்தை பகுப்பாய்வு:\n\nதற்போதைய போக்குகள்:\n- விலைகள் நிலையானவை, சிறிய ஏற்றத் தோற்றம்\n- நகர்ப்புற சந்தைகளில் நல்ல தேவை\n- ஏற்றுமதி வாய்ப்புகள் அதிகரிக்கின்றன\n\nவிலை கணிப்புகள் (அடுத்த 3 மாதங்கள்):\n- மாதம் 1: நிலையான விலைகள்\n- மாதம் 2: 5-10% அதிகரிப்பு எதிர்பார்க்கப்படுகிறது\n- மாதம் 3: உச்ச பருவம், சிறந்த விலைகள்\n\nபரிந்துரைகள்:\n- படிப்படியான விற்பனையைக் கவனியுங்கள்\n- அரசு-procurement விலைகளை கண்காணிக்கவும்\n- நேரடி சந்தை இணைப்புகளை ஆராயுங்கள்`
    };
    
    return marketPredictions[language] || marketPredictions.en;
}

// Weather endpoint
app.post('/get_weather', (req, res) => {
    try {
        const { location = '' } = req.body;
        
        // Mock weather data with farming advice
        const weather_data = {
            success: true,
            weather: {
                location: location || 'Your Area',
                temperature: '28°C',
                condition: 'Sunny',
                humidity: '65%',
                wind_speed: '12 km/h',
                pressure: '1013 hPa',
                farming_advice: 'Good weather for field preparation. Ideal for sowing operations.',
                forecast: [
                    { day: 'Today', temp: '28°C', condition: 'Sunny', advice: 'Good for fieldwork' },
                    { day: 'Tomorrow', temp: '26°C', condition: 'Partly Cloudy', advice: 'Continue planting' },
                    { day: 'Day 3', temp: '24°C', condition: 'Light Rain', advice: 'Delay irrigation' },
                    { day: 'Day 4', temp: '25°C', condition: 'Cloudy', advice: 'Monitor for pests' },
                    { day: 'Day 5', temp: '27°C', condition: 'Sunny', advice: 'Apply fertilizers' }
                ]
            }
        };
        
        return res.json(weather_data);
        
    } catch (error) {
        console.error('Error in weather endpoint:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

// Government schemes endpoint
app.post('/get_government_schemes', (req, res) => {
    try {
        const { state = 'all' } = req.body;
        
        // Mock data for government schemes
        const schemes_data = {
            success: true,
            schemes: [
                {
                    name: 'PM-KISAN',
                    government: 'Central Government',
                    description: 'Income support of ₹6,000 per year to all landholding farmer families',
                    link: 'https://pmkisan.gov.in'
                },
                {
                    name: 'Soil Health Card',
                    government: 'Central Government', 
                    description: 'Free soil testing and recommendations for appropriate fertilizer use',
                    link: 'https://soilhealth.dac.gov.in'
                },
                {
                    name: 'Pradhan Mantri Fasal Bima Yojana',
                    government: 'Central Government',
                    description: 'Crop insurance against natural calamities, pests & diseases',
                    link: 'https://pmfby.gov.in'
                },
                {
                    name: 'National Mission on Sustainable Agriculture',
                    government: 'Central Government',
                    description: 'Promotes sustainable agriculture through suitable technologies',
                    link: 'https://nmsa.dac.gov.in'
                }
            ]
        };
        
        return res.json(schemes_data);
        
    } catch (error) {
        console.error('Error in government schemes endpoint:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        message: 'Agro-GPT server is running',
        features: ['Chat', 'Soil Analysis', 'Disease Identification', 'Fertilizer Calculator', 'Irrigation Scheduler', 'Crop Rotation Planner', 'Market Predictions'],
        gemini_ai: genAI ? 'Active' : 'Inactive'
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Agro-GPT Application Starting...`);
    console.log(`📍 Application will be available at: http://localhost:${PORT}`);
    console.log(`❤️  Health check: http://localhost:${PORT}/health`);
    console.log(`🤖 AI Status: ${genAI ? 'Gemini AI Active' : 'Using Fallback Responses'}`);
    console.log(`🌱 Features: Chat, Soil Analysis, Disease ID, Fertilizer Calc, Irrigation Scheduler, Crop Rotation, Market Predictions`);
});
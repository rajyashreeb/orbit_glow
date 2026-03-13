document.addEventListener('DOMContentLoaded', () => {
    // Daily Updates Data
    const dailyTips = [
        { title: "Double Cleansing", desc: "Always double cleanse in the evening - first with an oil-based cleanser to remove makeup and SPF, then with a water-based cleanser to clean your skin." },
        { title: "Hydration is Key", desc: "Drink at least 8 glasses of water daily. Hydrated skin is healthy skin!" },
        { title: "Sunscreen Every Day", desc: "Apply SPF 30 or higher every morning, even on cloudy days. UV rays penetrate clouds!" },
        { title: "Don't Touch Your Face", desc: "Avoid touching your face throughout the day to prevent transferring bacteria and oils." },
        { title: "Beauty Sleep", desc: "Aim for 7-8 hours of sleep. Your skin repairs itself while you sleep!" },
        { title: "Gentle Exfoliation", desc: "Exfoliate 2-3 times a week to remove dead skin cells and reveal brighter skin." },
        { title: "Moisturize Damp Skin", desc: "Apply moisturizer to slightly damp skin to lock in extra hydration." }
    ];

    const weatherTips = [
        { condition: "Hot & Humid", tip: "Use lightweight, gel-based moisturizers. Don't skip sunscreen!" },
        { condition: "Cold & Dry", tip: "Switch to richer creams. Use a humidifier indoors." },
        { condition: "Rainy Season", tip: "Keep skin dry. Use antifungal powder in skin folds." },
        { condition: "Polluted Days", tip: "Double cleanse thoroughly. Use antioxidant serums." }
    ];

    const weeklyFocus = [
        { week: "Week 1", focus: "Hydration", desc: "Focus on drinking water and using hydrating products" },
        { week: "Week 2", focus: "Sun Protection", desc: "Perfect your SPF routine and reapplication" },
        { week: "Week 3", focus: "Gentle Exfoliation", desc: "Introduce mild exfoliation to your routine" },
        { week: "Week 4", focus: "Night Repair", desc: "Optimize your PM routine for skin repair" }
    ];

    // Initialize Daily Updates
    function initDailyUpdates() {
        // Set current date
        const dateElement = document.getElementById('current-date');
        const today = new Date();
        dateElement.textContent = today.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

        // Get daily tip based on day of week
        const dayOfWeek = today.getDay();
        const tip = dailyTips[dayOfWeek];
        const dailyTipElement = document.getElementById('daily-tip');
        dailyTipElement.innerHTML = `
            <h4>${tip.title}</h4>
            <p>${tip.desc}</p>
        `;

        // Get weather tip (cycling through based on day)
        const weatherTip = weatherTips[dayOfWeek % weatherTips.length];
        const weatherTipElement = document.getElementById('weather-tip');
        weatherTipElement.innerHTML = `
            <h4>${weatherTip.condition}</h4>
            <p>${weatherTip.tip}</p>
        `;

        // Get weekly focus
        const weekOfMonth = Math.floor((today.getDate() - 1) / 7);
        const focus = weeklyFocus[weekOfMonth % weeklyFocus.length];
        const weeklyFocusElement = document.getElementById('weekly-focus-content');
        weeklyFocusElement.innerHTML = `
            <div class="focus-badge">${focus.week}</div>
            <h4>${focus.focus}</h4>
            <p>${focus.desc}</p>
        `;
    }

    initDailyUpdates();

    // DOM Elements
    const uploadArea = document.getElementById('upload-area');
    const imageUpload = document.getElementById('image-upload');
    const previewArea = document.getElementById('preview-area');
    const imagePreview = document.getElementById('image-preview');
    const reuploadBtn = document.getElementById('reupload-btn');
    const analyzeBtn = document.getElementById('analyze-btn');
    const loader = document.getElementById('loader');
    const resultsSection = document.getElementById('results');
    const routineSection = document.getElementById('routine');
    const productsSection = document.getElementById('products');
    const nutritionSection = document.getElementById('nutrition');
    const validationMessage = document.getElementById('validation-message');
    
    // Face detection using simple color analysis
    function isLikelyFaceImage(imgElement) {
        return new Promise((resolve) => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            canvas.width = 100;
            canvas.height = 100;
            
            ctx.drawImage(imgElement, 0, 0, 100, 100);
            
            try {
                const imageData = ctx.getImageData(0, 0, 100, 100);
                const data = imageData.data;
                let skinTonePixels = 0;
                let totalPixels = 0;
                
                // Sample pixels to detect skin tones
                for (let i = 0; i < data.length; i += 4 * 10) { // Sample every 10th pixel
                    const r = data[i];
                    const g = data[i + 1];
                    const b = data[i + 2];
                    
                    // Skip white/transparent pixels
                    if (r > 250 && g > 250 && b > 250) continue;
                    
                    totalPixels++;
                    
                    // Skin tone detection based on RGB ranges
                    // Skin tones typically have: R > G > B, and R - G is relatively small
                    const isSkinTone = (
                        r > 60 && r < 255 &&
                        g > 40 && g < 220 &&
                        b > 20 && b < 180 &&
                        r > g && g > b &&
                        (r - g) < 50 &&
                        (g - b) < 50
                    );
                    
                    if (isSkinTone) {
                        skinTonePixels++;
                    }
                }
                
                // If more than 15% of pixels are skin-toned, likely a face
                const skinPercentage = totalPixels > 0 ? (skinTonePixels / totalPixels) * 100 : 0;
                resolve(skinPercentage > 15);
            } catch (e) {
                // If canvas analysis fails, allow the image
                resolve(true);
            }
        });
    }
    
    // Upload functionality
    uploadArea.addEventListener('click', () => {
        imageUpload.click();
    });

    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.style.backgroundColor = '#fcece8';
    });

    uploadArea.addEventListener('dragleave', () => {
        uploadArea.style.backgroundColor = '';
    });

    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.style.backgroundColor = '';
        if (e.dataTransfer.files.length > 0) {
            handleFile(e.dataTransfer.files[0]);
        }
    });

    imageUpload.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleFile(e.target.files[0]);
        }
    });

    function handleFile(file) {
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                imagePreview.src = e.target.result;
                uploadArea.classList.add('hidden');
                previewArea.classList.remove('hidden');
                validationMessage.classList.add('hidden');
                
                // Validate if image contains face/skin
                imagePreview.onload = async () => {
                    const isFace = await isLikelyFaceImage(imagePreview);
                    if (!isFace) {
                        validationMessage.classList.remove('hidden');
                        analyzeBtn.disabled = true;
                        analyzeBtn.style.opacity = '0.5';
                        analyzeBtn.style.cursor = 'not-allowed';
                    } else {
                        validationMessage.classList.add('hidden');
                        analyzeBtn.disabled = false;
                        analyzeBtn.style.opacity = '1';
                        analyzeBtn.style.cursor = 'pointer';
                    }
                };
            };
            reader.readAsDataURL(file);
        } else {
            alert('Please upload a valid image file.');
        }
    }

    reuploadBtn.addEventListener('click', () => {
        previewArea.classList.add('hidden');
        uploadArea.classList.remove('hidden');
        validationMessage.classList.add('hidden');
        imageUpload.value = '';
        analyzeBtn.disabled = false;
        analyzeBtn.style.opacity = '1';
        analyzeBtn.style.cursor = 'pointer';
    });

    // Dummy Data
    const skinProfiles = [
        {
            type: "Oily",
            typeDesc: "Excess sebum production, visible pores",
            score: 72,
            concerns: ["Enlarged pores", "Mild acne", "Shine across T-zone"],
            treatments: {
                homeRemedies: [
                    { name: "Honey & Cinnamon Mask", desc: "Mix 2 tbsp honey with 1 tsp cinnamon. Apply for 10 mins to reduce acne." },
                    { name: "Apple Cider Vinegar Toner", desc: "Dilute 1 part ACV with 3 parts water. Apply with cotton pad." },
                    { name: "Tea Tree Oil Spot Treatment", desc: "Dab diluted tea tree oil on blemishes before bed." },
                    { name: "Oatmeal Face Scrub", desc: "Mix ground oatmeal with honey. Gently scrub to absorb excess oil." }
                ],
                professional: [
                    { name: "Chemical Peels", desc: "Salicylic acid peels to unclog pores and control oil production." },
                    { name: "Microdermabrasion", desc: "Exfoliates dead skin cells and reduces pore appearance." },
                    { name: "Laser Therapy", desc: "Reduces oil gland activity and minimizes pores." },
                    { name: "LED Light Therapy", desc: "Blue light kills acne-causing bacteria." }
                ],
                diyMasks: [
                    { name: "Clay Mask", ingredients: "Bentonite clay + Rose water", benefit: "Absorbs excess oil" },
                    { name: "Egg White Mask", ingredients: "Egg white + Lemon juice", benefit: "Tightens pores" },
                    { name: "Yogurt Mask", ingredients: "Plain yogurt + Turmeric", benefit: "Balances skin pH" }
                ]
            },
            nutrition: {
                eat: ["Leafy greens (spinach, kale)", "Fatty fish (salmon, mackerel)", "Nuts and seeds", "Berries", "Green tea"],
                avoid: ["Dairy products", "Refined sugars", "Fried foods", "Processed snacks", "Excessive caffeine"],
                nutrients: [
                    { name: "Omega-3", icon: "fa-fish", desc: "Reduces inflammation" },
                    { name: "Zinc", icon: "fa-seedling", desc: "Regulates oil production" },
                    { name: "Vitamin A", icon: "fa-carrot", desc: "Promotes cell turnover" }
                ]
            },
            amRoutine: [
                { step: "Cleanser", name: "Salicylic Acid Gel Cleanser", desc: "Removes excess oil without stripping skin." },
                { step: "Toner", name: "Niacinamide Pore-Refining Toner", desc: "Minimizes pores and regulates sebum." },
                { step: "Moisturizer", name: "Oil-Free Lightweight Gel", desc: "Hydrates without adding shine." },
                { step: "Sunscreen", name: "Matte Finish SPF 50", desc: "Protects against UV with a non-greasy finish." }
            ],
            pmRoutine: [
                { step: "Cleanser", name: "Double Cleanse (Oil + Gel)", desc: "Breaks down sunscreen and deep cleans pores." },
                { step: "Treatment", name: "BHA Liquid Exfoliant", desc: "Unclogs pores and prevents breakouts." },
                { step: "Serum", name: "Hyaluronic Acid Serum", desc: "Provides water-based hydration." },
                { step: "Moisturizer", name: "Oil-Free Night Gel", desc: "Repairs skin barrier overnight." }
            ]
        },
        {
            type: "Dry & Sensitive",
            typeDesc: "Lacks oil, prone to flaking and redness",
            score: 65,
            concerns: ["Dry patches", "Redness", "Uneven texture"],
            treatments: {
                homeRemedies: [
                    { name: "Aloe Vera Gel", desc: "Apply pure aloe vera gel to soothe redness and hydrate." },
                    { name: "Oatmeal Bath", desc: "Add colloidal oatmeal to bath water to calm irritated skin." },
                    { name: "Cucumber Slices", desc: "Place chilled cucumber slices on face for 10 mins to reduce redness." },
                    { name: "Honey Mask", desc: "Apply raw honey for 15 mins to moisturize and heal." }
                ],
                professional: [
                    { name: "Hydrating Facials", desc: "Deep moisturizing treatments with hyaluronic acid." },
                    { name: "Gentle Chemical Peels", desc: "Lactic acid peels to improve texture without irritation." },
                    { name: "Oxygen Therapy", desc: "Infuses skin with oxygen and nutrients for healing." },
                    { name: "Cryotherapy", desc: "Reduces inflammation and soothes sensitive skin." }
                ],
                diyMasks: [
                    { name: "Avocado Mask", ingredients: "Mashed avocado + Honey", benefit: "Deep hydration" },
                    { name: "Banana Mask", ingredients: "Ripe banana + Yogurt", benefit: "Soothes irritation" },
                    { name: "Milk Compress", ingredients: "Cold milk + Cotton pads", benefit: "Calms redness" }
                ]
            },
            nutrition: {
                eat: ["Avocados", "Sweet potatoes", "Cucumbers", "Olive oil", "Fatty fish"],
                avoid: ["Spicy foods", "Alcohol", "Caffeine", "Hot beverages", "Citrus fruits"],
                nutrients: [
                    { name: "Vitamin E", icon: "fa-sun", desc: "Protects and moisturizes" },
                    { name: "Hyaluronic Acid", icon: "fa-water", desc: "Boosts hydration" },
                    { name: "Omega-3", icon: "fa-fish", desc: "Calms inflammation" }
                ]
            },
            amRoutine: [
                { step: "Cleanser", name: "Gentle Milky Cleanser", desc: "Cleanses without disrupting the skin barrier." },
                { step: "Toner", name: "Hydrating Rose Water", desc: "Soothes and preps skin for moisture." },
                { step: "Serum", name: "Ceramide Barrier Serum", desc: "Strengthens sensitive skin." },
                { step: "Moisturizer", name: "Rich Nourishing Cream", desc: "Locks in deep hydration." },
                { step: "Sunscreen", name: "Mineral SPF 30", desc: "Gentle UV protection for sensitive skin." }
            ],
            pmRoutine: [
                { step: "Cleanser", name: "Balm Cleanser", desc: "Melt away makeup gently." },
                { step: "Serum", name: "Centella Asiatica Extract", desc: "Calms redness and inflammation." },
                { step: "Treatment", name: "Squalane Oil", desc: "Adds necessary lipids back to skin." },
                { step: "Moisturizer", name: "Thick Repairing Night Cream", desc: "Intensive overnight healing." }
            ]
        },
        {
            type: "Combination",
            typeDesc: "Oily T-zone, normal to dry cheeks",
            score: 84,
            concerns: ["Occasional breakouts", "Uneven skin tone", "Slight dullness"],
            treatments: {
                homeRemedies: [
                    { name: "Turmeric Face Pack", desc: "Mix turmeric with yogurt. Apply for 15 mins to brighten skin." },
                    { name: "Green Tea Toner", desc: "Brew green tea, cool, and use as a toner for antioxidants." },
                    { name: "Papaya Exfoliation", desc: "Mashed ripe papaya contains natural enzymes for gentle exfoliation." },
                    { name: "Rose Water Mist", desc: "Spritz pure rose water throughout the day for hydration." }
                ],
                professional: [
                    { name: "Vitamin C Facials", desc: "Brightening treatments to even out skin tone." },
                    { name: "Micro-needling", desc: "Stimulates collagen for smoother, brighter skin." },
                    { name: "HydraFacial", desc: "Deep cleansing and hydration for dull skin." },
                    { name: "IPL Therapy", desc: "Intense Pulsed Light for skin tone correction." }
                ],
                diyMasks: [
                    { name: "Gram Flour Mask", ingredients: "Besan + Turmeric + Rose water", benefit: "Brightens complexion" },
                    { name: "Tomato Pulp", ingredients: "Fresh tomato pulp + Honey", benefit: "Evens skin tone" },
                    { name: "Coffee Scrub", ingredients: "Coffee grounds + Coconut oil", benefit: "Exfoliates and brightens" }
                ]
            },
            nutrition: {
                eat: ["Colorful vegetables", "Whole grains", "Lean proteins", "Citrus fruits", "Tomatoes"],
                avoid: ["Sugary drinks", "White bread", "Excess salt", "Alcohol", "Greasy foods"],
                nutrients: [
                    { name: "Vitamin C", icon: "fa-lemon", desc: "Brightens skin tone" },
                    { name: "Antioxidants", icon: "fa-shield-alt", desc: "Fights free radicals" },
                    { name: "Biotin", icon: "fa-egg", desc: "Supports skin health" }
                ]
            },
            amRoutine: [
                { step: "Cleanser", name: "Gentle Foaming Cleanser", desc: "Balances oil and hydrates." },
                { step: "Toner", name: "Balancing Witch Hazel", desc: "Evens out skin tone." },
                { step: "Serum", name: "Vitamin C Serum", desc: "Brightens and protects against free radicals." },
                { step: "Moisturizer", name: "Lightweight Lotion", desc: "Hydrates combination skin perfectly." },
                { step: "Sunscreen", name: "Broad Spectrum SPF 50", desc: "Essential daily protection." }
            ],
            pmRoutine: [
                { step: "Cleanser", name: "Hydrating Cleansing Lotion", desc: "Removes impurities softly." },
                { step: "Treatment", name: "AHA/BHA Blend", desc: "Targeted exfoliation for uneven texture." },
                { step: "Serum", name: "Niacinamide 10%", desc: "Improves overall skin texture and tone." },
                { step: "Moisturizer", name: "Nourishing Night Cream", desc: "Replenishes moisture balance." }
            ]
        }
    ];

    // Note: Replaced placeholders for product images with actual stock photos.
    const productDB = [
        {
            id: 1,
            name: "Glow Recipe Serum",
            desc: "A brightening serum that delivers an instant dewy glow.",
            img: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80",
            tag: "Best Seller",
            link: "https://www.amazon.in/s?k=Glow+Recipe+Watermelon+Glow+Niacinamide+Dew+Drops"
        },
        {
            id: 2,
            name: "Cerave Hydrating Cleanser",
            desc: "Formulated with ceramides and hyaluronic acid to restore the natural skin barrier.",
            img: "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80",
            tag: "Dermatologist Recommended",
            link: "https://www.amazon.in/s?k=Cerave+Hydrating+Cleanser"
        },
        {
            id: 3,
            name: "Laneige Blue Moisturizer",
            desc: "Intensely hydrating gel moisturizer that barrier-boosts.",
            img: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80",
            tag: "Hydration Hero",
            link: "https://www.amazon.in/s?k=Laneige+Water+Bank+Moisture+Cream"
        },
        {
            id: 4,
            name: "Minimalist Sunscreen",
            desc: "A lightweight, broad-spectrum SPF 50 sunscreen with multi-vitamins.",
            img: "https://images.unsplash.com/photo-1556228578-8c89e6adf883?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80",
            tag: "Essential",
            link: "https://www.amazon.in/s?k=Minimalist+Sunscreen+SPF+50"
        }
    ];

    // Analyze image for skin concerns using advanced detection
    function analyzeSkinConcerns(imgElement) {
        return new Promise((resolve) => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            canvas.width = 400;
            canvas.height = 400;
            
            ctx.drawImage(imgElement, 0, 0, 400, 400);
            
            try {
                // Get image data for analysis
                const imageData = ctx.getImageData(0, 0, 400, 400);
                const data = imageData.data;
                const width = 400;
                const height = 400;
                
                // Analysis metrics
                let totalR = 0, totalG = 0, totalB = 0;
                let darkAreas = 0, redAreas = 0, brightAreas = 0;
                let pixelCount = 0;
                
                // Wrinkle detection - look for linear patterns and texture variations
                let wrinkleScore = 0;
                let linePatterns = 0;
                
                // Acne detection - look for clustered red spots
                let acneClusters = 0;
                let redClusterMap = new Map();
                
                // Dark spot detection
                let darkSpots = 0;
                let darkSpotClusters = [];
                
                // Analyze pixels
                for (let y = 0; y < height; y += 2) {
                    for (let x = 0; x < width; x += 2) {
                        const i = (y * width + x) * 4;
                        const r = data[i];
                        const g = data[i + 1];
                        const b = data[i + 2];
                        
                        // Skip white/transparent background
                        if (r > 250 && g > 250 && b > 250) continue;
                        
                        totalR += r;
                        totalG += g;
                        totalB += b;
                        pixelCount++;
                        
                        // Detect dark areas
                        if (r < 90 && g < 90 && b < 90) {
                            darkAreas++;
                            darkSpots++;
                        }
                        
                        // Detect red areas (acne/inflammation)
                        if (r > 150 && g < 120 && b < 120) {
                            redAreas++;
                            const key = `${Math.floor(x/20)}-${Math.floor(y/20)}`;
                            redClusterMap.set(key, (redClusterMap.get(key) || 0) + 1);
                        }
                        
                        // Detect bright/healthy areas
                        if (r > 180 && g > 140 && b > 120) {
                            brightAreas++;
                        }
                    }
                }
                
                // WRINKLE DETECTION: Analyze texture patterns
                // Look for linear patterns that indicate wrinkles
                for (let y = 10; y < height - 10; y += 5) {
                    for (let x = 10; x < width - 10; x += 5) {
                        const i = (y * width + x) * 4;
                        const r = data[i];
                        const g = data[i + 1];
                        const b = data[i + 2];
                        
                        if (r > 250 && g > 250 && b > 250) continue;
                        
                        // Check horizontal line patterns (wrinkles often appear as horizontal lines)
                        let horizontalShadow = 0;
                        let verticalShadow = 0;
                        
                        // Check 10 pixels to the right
                        for (let k = 1; k <= 10; k++) {
                            const rightIdx = (y * width + (x + k)) * 4;
                            const rightR = data[rightIdx];
                            if (rightR < r - 20) horizontalShadow++;
                        }
                        
                        // Check 10 pixels below
                        for (let k = 1; k <= 10; k++) {
                            const belowIdx = ((y + k) * width + x) * 4;
                            const belowR = data[belowIdx];
                            if (belowR < r - 20) verticalShadow++;
                        }
                        
                        // If we find alternating light/dark patterns, it might be wrinkles
                        if (horizontalShadow >= 3 && horizontalShadow <= 8) {
                            linePatterns++;
                        }
                        if (verticalShadow >= 3 && verticalShadow <= 8) {
                            linePatterns++;
                        }
                    }
                }
                
                // Calculate wrinkle score based on line patterns
                wrinkleScore = (linePatterns / (pixelCount / 10)) * 100;
                
                // Count acne clusters
                redClusterMap.forEach((count, key) => {
                    if (count > 5) acneClusters++;
                });
                
                if (pixelCount === 0) {
                    resolve(generateRealisticConcerns('normal', 0, 0, 0, 0));
                    return;
                }
                
                // Calculate average skin tone
                const avgR = totalR / pixelCount;
                const avgG = totalG / pixelCount;
                const avgB = totalB / pixelCount;
                
                // Determine skin type based on color analysis
                let skinType = 'normal';
                
                // Oily skin - more yellow/warm
                if (avgR > avgG && avgG > avgB && avgR - avgG < 30 && avgG - avgB > 20) {
                    skinType = 'oily';
                }
                // Dry skin - lighter/pinker
                else if (avgR > 200 && avgG > 170 && avgB > 150 && avgR - avgG < 20) {
                    skinType = 'dry';
                }
                // Combination
                else if (avgR > 160 && avgG > 130 && avgB > 110) {
                    skinType = 'combination';
                }
                
                // Calculate concern levels
                const darkSpotLevel = (darkAreas / pixelCount) * 100;
                const rednessLevel = (redAreas / pixelCount) * 100;
                const healthLevel = (brightAreas / pixelCount) * 100;
                const acneLevel = (acneClusters / 100) * 100;
                
                // Generate concerns based on actual detected features
                const concerns = generateRealisticConcerns(skinType, darkSpotLevel, rednessLevel, healthLevel, wrinkleScore, acneLevel);
                
                resolve(concerns);
            } catch (e) {
                resolve(generateRealisticConcerns('normal', 0, 0, 0, 0));
            }
        });
    }
    
    // Generate realistic skin concerns based on detected skin type and features
    function generateRealisticConcerns(skinType, darkSpotLevel = 0, rednessLevel = 0, healthLevel = 0, wrinkleScore = 0, acneLevel = 0) {
        const concerns = [];
        
        // PRIORITY: Add detected concerns first based on actual image analysis
        
        // Wrinkles detection - HIGH PRIORITY
        if (wrinkleScore > 3) {
            const wrinkleSeverity = wrinkleScore > 15 ? 'High' : wrinkleScore > 8 ? 'Moderate' : 'Mild';
            const wrinklePercent = Math.min(55, Math.round(wrinkleScore * 2.5));
            concerns.push({
                name: 'Wrinkles / Fine Lines',
                severity: wrinkleSeverity,
                percentage: wrinklePercent,
                cause: 'Natural aging process, repeated facial expressions, sun damage, and collagen breakdown',
                meaning: 'Skin develops creases and lines due to loss of elasticity and reduced collagen production'
            });
        }
        
        // Acne detection
        if (acneLevel > 2 || rednessLevel > 3) {
            const acneSeverity = (acneLevel > 8 || rednessLevel > 6) ? 'High' : (acneLevel > 4 || rednessLevel > 3) ? 'Moderate' : 'Mild';
            const acnePercent = Math.min(50, Math.round(Math.max(acneLevel, rednessLevel) * 3));
            concerns.push({
                name: 'Acne / Pimples',
                severity: acneSeverity,
                percentage: acnePercent,
                cause: 'Clogged pores, excess sebum production, bacteria (P. acnes), and inflammation',
                meaning: 'Inflamed hair follicles create raised, red bumps that may contain pus or be painful'
            });
        }
        
        // Dark spots detection
        if (darkSpotLevel > 2) {
            const spotSeverity = darkSpotLevel > 7 ? 'Moderate' : 'Mild';
            const spotPercent = Math.min(45, Math.round(darkSpotLevel * 2.5));
            concerns.push({
                name: 'Dark Spots / Hyperpigmentation',
                severity: spotSeverity,
                percentage: spotPercent,
                cause: 'Excess melanin production triggered by sun exposure, hormonal changes, acne scars, or aging',
                meaning: 'Patches of skin become darker than surrounding areas due to increased melanin deposition'
            });
        }
        
        // Blackheads detection
        if (darkSpotLevel > 1.5 && darkSpotLevel < 6 && skinType === 'oily') {
            concerns.push({
                name: 'Blackheads',
                severity: 'Mild to Moderate',
                percentage: Math.round(darkSpotLevel * 2),
                cause: 'Clogged hair follicles filled with oil and dead skin cells that oxidize when exposed to air',
                meaning: 'Open comedones appear as small black dots on skin surface, commonly on nose and chin'
            });
        }
        
        // Add skin-type specific concerns if we have fewer than 4 concerns
        if (concerns.length < 4) {
            const skinTypeConcerns = {
                oily: [
                    { name: 'Excess Oil / Shine', severity: 'Moderate', minPercent: 25, maxPercent: 40 },
                    { name: 'Enlarged Pores', severity: 'Mild to Moderate', minPercent: 15, maxPercent: 30 }
                ],
                dry: [
                    { name: 'Dry Patches', severity: 'Moderate', minPercent: 20, maxPercent: 38 },
                    { name: 'Skin Dehydration', severity: 'Mild to Moderate', minPercent: 15, maxPercent: 32 }
                ],
                combination: [
                    { name: 'T-Zone Oiliness', severity: 'Moderate', minPercent: 22, maxPercent: 38 },
                    { name: 'Uneven Skin Texture', severity: 'Mild', minPercent: 12, maxPercent: 25 }
                ],
                normal: [
                    { name: 'Minor Texture Issues', severity: 'Very Mild', minPercent: 5, maxPercent: 15 },
                    { name: 'Occasional Dryness', severity: 'Very Mild', minPercent: 5, maxPercent: 12 }
                ]
            };
            
            const baseConcerns = skinTypeConcerns[skinType] || skinTypeConcerns.normal;
            
            baseConcerns.forEach(concern => {
                // Only add if we don't already have similar concern
                const exists = concerns.some(c => 
                    c.name.includes(concern.name.split(' ')[0])
                );
                
                if (!exists && concerns.length < 5) {
                    const percentage = Math.round(concern.minPercent + Math.random() * (concern.maxPercent - concern.minPercent));
                    concerns.push({
                        name: concern.name,
                        severity: concern.severity,
                        percentage: percentage,
                        cause: getConcernCause(concern.name),
                        meaning: getConcernMeaning(concern.name)
                    });
                }
            });
        }
        
        // Sort by percentage (highest first)
        concerns.sort((a, b) => b.percentage - a.percentage);
        
        // Return top 5 concerns
        return concerns.slice(0, 5);
    }
    
    // Get cause for each concern type
    function getConcernCause(concernName) {
        const causes = {
            'Excess Oil / Shine': 'Overactive sebaceous glands producing too much sebum, often genetic or hormonal',
            'Enlarged Pores': 'Excess oil, dead skin cells, and debris stretching pore openings',
            'Blackheads': 'Clogged hair follicles with oil and dead skin cells exposed to air',
            'Occasional Breakouts': 'Hormonal fluctuations, stress, diet, or improper skincare routine',
            'Dry Patches': 'Insufficient moisture retention, harsh weather, or over-cleansing',
            'Fine Lines / Dehydration': 'Lack of moisture, natural aging, or environmental damage',
            'Flaky Skin': 'Rapid skin cell turnover without proper exfoliation or hydration',
            'Dullness': 'Buildup of dead skin cells, poor circulation, or lack of hydration',
            'T-Zone Oiliness': 'Concentrated sebaceous glands in forehead, nose, and chin area',
            'Uneven Skin Texture': 'Mix of oily and dry areas creating inconsistent skin surface',
            'Occasional Pimples': 'Hormonal changes, stress, or product buildup in specific areas',
            'Minor Fine Lines': 'Natural aging process, facial expressions, or sun exposure',
            'Occasional Dryness': 'Environmental factors, seasonal changes, or insufficient hydration',
            'Minor Uneven Tone': 'Sun exposure, post-acne marks, or natural skin variations'
        };
        return causes[concernName] || 'Various factors including genetics, environment, and skincare habits';
    }
    
    // Get meaning for each concern type
    function getConcernMeaning(concernName) {
        const meanings = {
            'Excess Oil / Shine': 'Skin produces more sebum than needed, creating a greasy appearance and potential for clogged pores',
            'Enlarged Pores': 'Pores appear larger and more visible, often collecting dirt and oil',
            'Blackheads': 'Small dark bumps on skin surface where pores are clogged with oxidized oil',
            'Occasional Breakouts': 'Periodic appearance of pimples, whiteheads, or inflamed bumps',
            'Dry Patches': 'Areas of skin that feel tight, rough, or show visible flaking',
            'Fine Lines / Dehydration': 'Small creases and wrinkles due to lack of moisture and elasticity',
            'Flaky Skin': 'Visible shedding of dead skin cells creating a rough texture',
            'Dullness': 'Skin lacks radiance and appears tired or lifeless',
            'T-Zone Oiliness': 'Forehead, nose, and chin areas are oilier than cheeks and other areas',
            'Uneven Skin Texture': 'Skin feels rough or bumpy with some areas smoother than others',
            'Occasional Pimples': 'Spots of inflammation that appear periodically in certain areas',
            'Minor Fine Lines': 'Early signs of aging visible as small creases, especially around eyes and mouth',
            'Occasional Dryness': 'Temporary tightness or roughness that comes and goes',
            'Minor Uneven Tone': 'Slight variations in skin color creating a less uniform appearance'
        };
        return meanings[concernName] || 'Affects skin appearance and texture, requiring targeted skincare approach';
    }

    // Analyze Action
    analyzeBtn.addEventListener('click', async () => {
        previewArea.classList.add('hidden');
        loader.classList.remove('hidden');
        
        // Perform image analysis
        const skinConcerns = await analyzeSkinConcerns(imagePreview);
        
        // Simulate network request/processing time
        setTimeout(() => {
            loader.classList.add('hidden');
            displayResults(skinConcerns);
        }, 1500);
    });

    function displayResults(detectedConcerns = []) {
        // Pick a random profile
        const profile = skinProfiles[Math.floor(Math.random() * skinProfiles.length)];
        
        // Populate Results
        document.getElementById('skin-type').textContent = profile.type;
        document.getElementById('skin-type-desc').textContent = profile.typeDesc;
        
        // Animate circular progress
        const scoreElement = document.getElementById('health-score');
        const circleParams = document.querySelector('.circular-progress');
        let currentScore = 0;
        const targetScore = profile.score;
        
        const scoreInterval = setInterval(() => {
            if (currentScore >= targetScore) {
                clearInterval(scoreInterval);
            } else {
                currentScore++;
                scoreElement.textContent = currentScore + '%';
                circleParams.style.background = `conic-gradient(var(--pink-main) ${currentScore * 3.6}deg, var(--beige) 0deg)`;
            }
        }, 20);

        // Populate Concerns
        const concernsList = document.getElementById('concerns-list');
        concernsList.innerHTML = '';
        profile.concerns.forEach(concern => {
            const li = document.createElement('li');
            li.innerHTML = `<i class="fa-solid fa-circle-check"></i> ${concern}`;
            concernsList.appendChild(li);
        });
        
        // Populate Detailed Skin Analysis
        const skinIssuesGrid = document.getElementById('skin-issues-grid');
        skinIssuesGrid.innerHTML = '';
        
        if (detectedConcerns.length > 0) {
            detectedConcerns.forEach(issue => {
                const severityClass = issue.severity.toLowerCase().replace(/\s+/g, '-');
                skinIssuesGrid.innerHTML += `
                    <div class="skin-issue-item ${severityClass}">
                        <div class="issue-main">
                            <div class="issue-name">${issue.name}</div>
                            <div class="issue-severity">${issue.severity}</div>
                        </div>
                        <div class="issue-bar-container">
                            <div class="issue-bar">
                                <div class="issue-fill" style="width: ${issue.percentage}%"></div>
                            </div>
                            <div class="issue-percentage">${issue.percentage}% detected</div>
                        </div>
                        <div class="issue-details">
                            <p class="issue-cause"><strong>What caused this:</strong> ${issue.cause}</p>
                            <p class="issue-meaning"><strong>What it means:</strong> ${issue.meaning}</p>
                        </div>
                    </div>
                `;
            });
        } else {
            skinIssuesGrid.innerHTML = '<p class="no-issues">No significant skin concerns detected. Your skin looks healthy!</p>';
        }

        // Populate Routines
        const amRoutineList = document.getElementById('am-routine');
        amRoutineList.innerHTML = '';
        profile.amRoutine.forEach((step, index) => {
            amRoutineList.innerHTML += `
                <li class="routine-step">
                    <div class="step-number">${index + 1}</div>
                    <div class="step-content">
                        <h4>${step.step}: ${step.name}</h4>
                        <p>${step.desc}</p>
                    </div>
                </li>
            `;
        });

        const pmRoutineList = document.getElementById('pm-routine');
        pmRoutineList.innerHTML = '';
        profile.pmRoutine.forEach((step, index) => {
            pmRoutineList.innerHTML += `
                <li class="routine-step">
                    <div class="step-number">${index + 1}</div>
                    <div class="step-content">
                        <h4>${step.step}: ${step.name}</h4>
                        <p>${step.desc}</p>
                    </div>
                </li>
            `;
        });

        // Populate Products
        const productsGrid = document.getElementById('products-grid');
        productsGrid.innerHTML = '';
        productDB.forEach(product => {
            const productCard = document.createElement('div');
            productCard.className = 'product-card';
            productCard.innerHTML = `
                <div class="product-img-container">
                    <span class="product-tag">${product.tag}</span>
                    <img src="${product.img}" alt="${product.name}">
                </div>
                <div class="product-info">
                    <h3>${product.name}</h3>
                    <p>${product.desc}</p>
                    <a href="${product.link}" target="_blank" rel="noopener noreferrer" class="btn-primary buy-now-btn" style="text-decoration: none; display: inline-block; text-align: center;">
                        Buy Now <i class="fa-solid fa-cart-shopping"></i>
                    </a>
                </div>
            `;
            productsGrid.appendChild(productCard);
        });

        // Nutrition filtering logic continues below

        // Populate Nutrition
        const foodsEatList = document.getElementById('foods-eat-list');
        foodsEatList.innerHTML = '';
        profile.nutrition.eat.forEach(food => {
            foodsEatList.innerHTML += `
                <li class="nutrition-item">
                    <i class="fa-solid fa-check-circle"></i>
                    <span>${food}</span>
                </li>
            `;
        });

        const foodsAvoidList = document.getElementById('foods-avoid-list');
        foodsAvoidList.innerHTML = '';
        profile.nutrition.avoid.forEach(food => {
            foodsAvoidList.innerHTML += `
                <li class="nutrition-item">
                    <i class="fa-solid fa-times-circle"></i>
                    <span>${food}</span>
                </li>
            `;
        });

        const nutrientsGrid = document.getElementById('nutrients-grid');
        nutrientsGrid.innerHTML = '';
        profile.nutrition.nutrients.forEach(nutrient => {
            nutrientsGrid.innerHTML += `
                <div class="nutrient-card">
                    <i class="fa-solid ${nutrient.icon}"></i>
                    <h4>${nutrient.name}</h4>
                    <p>${nutrient.desc}</p>
                </div>
            `;
        });

        // Populate Treatments
        const treatmentsSection = document.getElementById('treatments');
        const homeRemediesList = document.getElementById('home-remedies-list');
        homeRemediesList.innerHTML = '';
        profile.treatments.homeRemedies.forEach(remedy => {
            homeRemediesList.innerHTML += `
                <li class="treatment-item">
                    <h4>${remedy.name}</h4>
                    <p>${remedy.desc}</p>
                </li>
            `;
        });

        const professionalTreatmentsList = document.getElementById('professional-treatments-list');
        professionalTreatmentsList.innerHTML = '';
        profile.treatments.professional.forEach(treatment => {
            professionalTreatmentsList.innerHTML += `
                <li class="treatment-item">
                    <h4>${treatment.name}</h4>
                    <p>${treatment.desc}</p>
                </li>
            `;
        });

        const masksGrid = document.getElementById('masks-grid');
        masksGrid.innerHTML = '';
        profile.treatments.diyMasks.forEach(mask => {
            masksGrid.innerHTML += `
                <div class="mask-card">
                    <h4>${mask.name}</h4>
                    <p class="mask-ingredients"><i class="fa-solid fa-bowl-food"></i> ${mask.ingredients}</p>
                    <p class="mask-benefit"><i class="fa-solid fa-sparkles"></i> ${mask.benefit}</p>
                </div>
            `;
        });

        // Show sections
        resultsSection.classList.remove('hidden');
        routineSection.classList.remove('hidden');
        productsSection.classList.remove('hidden');
        nutritionSection.classList.remove('hidden');
        treatmentsSection.classList.remove('hidden');
        
        // Add fade in animations
        resultsSection.classList.add('fade-in');
        
        setTimeout(() => {
            routineSection.classList.add('fade-in');
        }, 400);
        
        setTimeout(() => {
            productsSection.classList.add('fade-in');
        }, 800);
        
        setTimeout(() => {
            nutritionSection.classList.add('fade-in');
        }, 1200);
        
        setTimeout(() => {
            treatmentsSection.classList.add('fade-in');
        }, 1600);
        
        // Scroll to results
        resultsSection.scrollIntoView({ behavior: 'smooth' });
    }

    // Full Analysis PDF Download
    const downloadFullAnalysisPdf = document.getElementById('download-full-analysis-pdf');
    
    downloadFullAnalysisPdf.addEventListener('click', () => {
        // Create a new window for PDF content
        const printWindow = window.open('', '_blank');
        
        // Set current date
        const today = new Date();
        const dateStr = today.toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        });
        
        // Get current profile data
        const skinTypeEl = document.getElementById('skin-type');
        const skinTypeDescEl = document.getElementById('skin-type-desc');
        const healthScoreEl = document.getElementById('health-score');
        
        const skinType = skinTypeEl ? skinTypeEl.textContent.trim() : 'Not analyzed';
        const skinTypeDesc = skinTypeDescEl ? skinTypeDescEl.textContent.trim() : '';
        const healthScore = healthScoreEl ? healthScoreEl.textContent.trim() : 'N/A';
        
        // Build PDF HTML content
        let content = `
<!DOCTYPE html>
<html>
<head>
    <title>Orbit Glow - Skin Analysis Report</title>
    <style>
        body { 
            font-family: Arial, sans-serif; 
            color: #000; 
            background: #fff; 
            padding: 40px; 
            line-height: 1.6;
            max-width: 800px;
            margin: 0 auto;
        }
        h1 { font-size: 24px; text-align: center; margin: 0 0 5px 0; }
        .subtitle { font-size: 12px; text-align: center; margin: 0 0 3px 0; }
        .date { font-size: 10px; text-align: center; margin: 0 0 20px 0; }
        h2 { font-size: 16px; border-bottom: 1px solid #000; padding-bottom: 5px; margin: 20px 0 10px 0; }
        p { margin: 0 0 5px 0; font-size: 11px; }
        ul { margin: 5px 0 10px 0; padding-left: 20px; }
        li { margin-bottom: 3px; font-size: 11px; }
        .step { margin-bottom: 8px; }
        .step-title { font-weight: bold; }
        .step-desc { font-size: 10px; margin-left: 10px; }
        hr { border: none; border-top: 1px solid #000; margin: 20px 0 10px 0; }
        .footer { font-size: 9px; text-align: center; margin-top: 5px; }
    </style>
</head>
<body>
    <h1>Orbit Glow</h1>
    <p class="subtitle">Complete Skin Analysis Report</p>
    <p class="date">Generated on: ${dateStr}</p>
    <hr>
    
    <h2>Skin Analysis Results</h2>
    <p><strong>Skin Type:</strong> ${skinType}</p>
    <p><strong>Description:</strong> ${skinTypeDesc}</p>
    <p><strong>Health Score:</strong> ${healthScore}</p>
    
    <h2>Detected Concerns</h2>
    <ul>
`;
        
        // Add concerns
        const concerns = document.querySelectorAll('#concerns-list li');
        if (concerns.length > 0) {
            concerns.forEach(concern => {
                content += `<li>${concern.textContent.trim()}</li>`;
            });
        } else {
            content += `<li>No major concerns detected</li>`;
        }
        
        content += `
    </ul>
    
    <h2>Morning Routine (AM)</h2>
`;
        
        // Add AM routine
        const amSteps = document.querySelectorAll('#am-routine .routine-step');
        amSteps.forEach((step, index) => {
            const title = step.querySelector('h4');
            const desc = step.querySelector('p');
            const titleText = title ? title.textContent.trim() : '';
            const descText = desc ? desc.textContent.trim() : '';
            content += `
    <div class="step">
        <p class="step-title">Step ${index + 1}: ${titleText}</p>
        <p class="step-desc">${descText}</p>
    </div>`;
        });
        
        content += `
    
    <h2>Night Routine (PM)</h2>
`;
        
        // Add PM routine
        const pmSteps = document.querySelectorAll('#pm-routine .routine-step');
        pmSteps.forEach((step, index) => {
            const title = step.querySelector('h4');
            const desc = step.querySelector('p');
            const titleText = title ? title.textContent.trim() : '';
            const descText = desc ? desc.textContent.trim() : '';
            content += `
    <div class="step">
        <p class="step-title">Step ${index + 1}: ${titleText}</p>
        <p class="step-desc">${descText}</p>
    </div>`;
        });
        
        content += `
    
    <h2>Nutrition Recommendations</h2>
    <p><strong>Foods to Eat:</strong></p>
    <ul>
`;
        
        // Add foods to eat
        const foodsEat = document.querySelectorAll('#foods-eat-list .nutrition-item');
        foodsEat.forEach(food => {
            content += `<li>${food.textContent.trim()}</li>`;
        });
        
        content += `
    </ul>
    <p><strong>Foods to Avoid:</strong></p>
    <ul>
`;
        
        // Add foods to avoid
        const foodsAvoid = document.querySelectorAll('#foods-avoid-list .nutrition-item');
        foodsAvoid.forEach(food => {
            content += `<li>${food.textContent.trim()}</li>`;
        });
        
        content += `
    </ul>
    
    <h2>Key Nutrients</h2>
`;
        
        // Add nutrients
        const nutrients = document.querySelectorAll('.nutrient-card');
        nutrients.forEach(nutrient => {
            const name = nutrient.querySelector('h4');
            const desc = nutrient.querySelector('p');
            const nameText = name ? name.textContent.trim() : '';
            const descText = desc ? desc.textContent.trim() : '';
            content += `<p><strong>${nameText}:</strong> ${descText}</p>`;
        });
        
        content += `
    
    <h2>Recommended Products</h2>
`;
        
        // Add products
        const products = document.querySelectorAll('.product-card');
        products.forEach((product, index) => {
            const name = product.querySelector('h3');
            const desc = product.querySelector('.product-info p');
            const tag = product.querySelector('.product-tag');
            const nameText = name ? name.textContent.trim() : '';
            const descText = desc ? desc.textContent.trim() : '';
            const tagText = tag ? ` (${tag.textContent.trim()})` : '';
            content += `
    <div class="step">
        <p class="step-title">${index + 1}. ${nameText}${tagText}</p>
        <p class="step-desc">${descText}</p>
    </div>`;
        });
        
        content += `
    
    <h2>Treatments & Home Remedies</h2>
    <h3>Home Remedies</h3>
`;
        
        // Add home remedies
        const homeRemedies = document.querySelectorAll('#home-remedies-list .treatment-item');
        homeRemedies.forEach(remedy => {
            const name = remedy.querySelector('h4');
            const desc = remedy.querySelector('p');
            const nameText = name ? name.textContent.trim() : '';
            const descText = desc ? desc.textContent.trim() : '';
            content += `
    <div class="step">
        <p class="step-title">${nameText}</p>
        <p class="step-desc">${descText}</p>
    </div>`;
        });
        
        content += `
    
    <h3>Professional Treatments</h3>
`;
        
        // Add professional treatments
        const professionalTreatments = document.querySelectorAll('#professional-treatments-list .treatment-item');
        professionalTreatments.forEach(treatment => {
            const name = treatment.querySelector('h4');
            const desc = treatment.querySelector('p');
            const nameText = name ? name.textContent.trim() : '';
            const descText = desc ? desc.textContent.trim() : '';
            content += `
    <div class="step">
        <p class="step-title">${nameText}</p>
        <p class="step-desc">${descText}</p>
    </div>`;
        });
        
        content += `
    
    <h3>DIY Face Masks</h3>
`;
        
        // Add DIY masks
        const masks = document.querySelectorAll('.mask-card');
        masks.forEach(mask => {
            const name = mask.querySelector('h4');
            const ingredients = mask.querySelector('.mask-ingredients');
            const benefit = mask.querySelector('.mask-benefit');
            const nameText = name ? name.textContent.trim() : '';
            const ingredientsText = ingredients ? ingredients.textContent.trim() : '';
            const benefitText = benefit ? benefit.textContent.trim() : '';
            content += `
    <div class="step">
        <p class="step-title">${nameText}</p>
        <p class="step-desc">${ingredientsText}</p>
        <p class="step-desc">${benefitText}</p>
    </div>`;
        });
        
        content += `
    
    <hr>
    <p class="footer">Generated by Orbit Glow AI Skincare Analyzer</p>
    <p class="footer">Created by Aditya Patil, Akhilesh Jain, Nisarga M Jain, Rajyashree B D</p>
</body>
</html>`;
        
        // Write to new window and print
        printWindow.document.write(content);
        printWindow.document.close();
        
        // Wait for content to load then print
        printWindow.onload = function() {
            setTimeout(() => {
                printWindow.print();
            }, 500);
        };
    });

});

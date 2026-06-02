let map;
let currentMarkers = [];
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

// Caching variables for smooth recalculation
let lastStartStr = "";
let lastEndStr = "";
let lastStartCoords = null;
let lastEndCoords = null;

// Routing Preference State
window.preferMainRoadsActive = false;

function initMap() {
    map = new maplibregl.Map({
        container: 'map',
        style: {
            'version': 8,
            'sources': {
                'raster-tiles': {
                    'type': 'raster',
                    'tiles': [
                        'https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png',
                        'https://b.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png',
                        'https://c.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png'
                    ],
                    'tileSize': 256,
                    'attribution': '&copy; OpenStreetMap &copy; CartoDB'
                }
            },
            'layers': [
                {
                    'id': 'simple-tiles',
                    'type': 'raster',
                    'source': 'raster-tiles',
                    'minzoom': 0,
                    'maxzoom': 20
                }
            ]
        },
        center: [72.5714, 23.0225],
        zoom: 13,
        maxZoom: 19,
        attributionControl: false
    });

    map.on('load', () => {
        setupUI();
        if (typeof initSafetyMode === 'function') {
            initSafetyMode(map);
        }
    });
}

function setupUI() {
    // Controls
    document.getElementById('zoom-in-btn').addEventListener('click', () => map.zoomIn());
    document.getElementById('zoom-out-btn').addEventListener('click', () => map.zoomOut());
    
    document.getElementById('my-location-btn').addEventListener('click', () => {
        map.flyTo({ center: [72.5714, 23.0225], zoom: 13 });
    });

    // Panel Toggles
    const searchPanel = document.getElementById('search-panel');
    const directionsPanel = document.getElementById('directions-panel');
    
    document.getElementById('directions-toggle-btn').addEventListener('click', () => {
        searchPanel.classList.add('hidden');
        directionsPanel.classList.remove('closed');
    });

    document.getElementById('close-directions-btn').addEventListener('click', () => {
        directionsPanel.classList.add('closed');
        searchPanel.classList.remove('hidden');
    });

    document.getElementById('swap-btn').addEventListener('click', () => {
        const startInput = document.getElementById('start-input');
        const endInput = document.getElementById('end-input');
        const temp = startInput.value;
        startInput.value = endInput.value;
        endInput.value = temp;
    });

    // Main Search
    const mainSearchBtn = document.getElementById('main-search-btn');
    const mainSearchInput = document.getElementById('main-search-input');
    
    const performSearch = () => {
        const query = mainSearchInput.value.trim();
        if (query) {
            geocodeAndPin(query);
        }
    };

    mainSearchBtn.addEventListener('click', performSearch);
    mainSearchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') performSearch();
    });

    // Prefer Main Roads Chip Toggle
    const preferMainRoadsBtn = document.getElementById('prefer-main-roads-btn');
    preferMainRoadsBtn.addEventListener('click', () => {
        window.preferMainRoadsActive = !window.preferMainRoadsActive;
        preferMainRoadsBtn.classList.toggle('active', window.preferMainRoadsActive);
        
        // Recalculate route if active
        const startStr = document.getElementById('start-input').value.trim();
        const endStr = document.getElementById('end-input').value.trim();
        if (startStr && endStr && document.getElementById('route-info').style.display === 'block') {
            calculateAndDrawRoute(startStr, endStr);
        }
    });

    // Directions
    document.getElementById('get-directions-btn').addEventListener('click', () => {
        const startStr = document.getElementById('start-input').value.trim();
        const endStr = document.getElementById('end-input').value.trim();
        
        if (startStr && endStr) {
            calculateAndDrawRoute(startStr, endStr);
        } else {
            alert('Please enter both a starting point and a destination.');
        }
    });
}

function clearMap() {
    currentMarkers.forEach(marker => marker.remove());
    currentMarkers = [];
    if (map.getSource('route-main')) {
        map.removeLayer('route-main');
        map.removeSource('route-main');
    }
    if (map.getSource('route-alt')) {
        map.removeLayer('route-alt');
        map.removeSource('route-alt');
    }
}

async function getCoordinates(query) {
    let searchQuery = query.toLowerCase().includes('ahmedabad') ? query : query + ' Ahmedabad';
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(searchQuery)}&limit=1`;
    try {
        const res = await fetch(url);
        const data = await res.json();
        if (data && data.features && data.features.length > 0) {
            const coords = data.features[0].geometry.coordinates;
            const props = data.features[0].properties;
            let displayName = props.name || query;
            if (props.city && props.name !== props.city) displayName += ', ' + props.city;
            
            return {
                coords: [parseFloat(coords[0]), parseFloat(coords[1])],
                placeName: displayName
            };
        }
    } catch (e) {
        console.error('Geocoding error:', e);
    }
    return null;
}

async function geocodeAndPin(query) {
    const result = await getCoordinates(query);
    if (!result) {
        alert(`Location "${query}" not found.`);
        return;
    }

    clearMap();
    map.flyTo({ center: result.coords, zoom: 16, essential: true });

    const el = document.createElement('div');
    el.className = 'google-marker';

    const shortName = result.placeName.split(',')[0];
    const marker = new maplibregl.Marker({ element: el })
        .setLngLat(result.coords)
        .setPopup(new maplibregl.Popup({ offset: 35 }).setHTML(`
            <div style="font-family: Roboto, sans-serif; font-size: 14px; padding: 5px;">
                <b style="font-size: 16px;">${shortName}</b><br>
                <span style="color:#70757a; font-size:12px;">${result.placeName}</span>
            </div>
        `))
        .addTo(map);
        
    marker.togglePopup();
    currentMarkers.push(marker);
}

// ==========================================
// ROUTING WEIGHTS AND SCORING HELPERS
// ==========================================

// Haversine distance in meters
function getDistance(coord1, coord2) {
    const R = 6371e3; // Earth radius in meters
    const lat1 = coord1[1] * Math.PI / 180;
    const lat2 = coord2[1] * Math.PI / 180;
    const deltaLat = (coord2[1] - coord1[1]) * Math.PI / 180;
    const deltaLng = (coord2[0] - coord1[0]) * Math.PI / 180;
    
    const a = Math.sin(deltaLat/2) * Math.sin(deltaLat/2) +
            Math.cos(lat1) * Math.cos(lat2) *
            Math.sin(deltaLng/2) * Math.sin(deltaLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    
    return R * c;
}

// Calculate main roads score (higher means prefers larger arterials)
function calculateMainRoadScore(route) {
    const steps = route.legs[0].steps;
    if (!steps || steps.length === 0) return 0;
    
    let totalScore = 0;
    let scoredDistance = 0;
    const totalSteps = steps.length;
    
    steps.forEach((step, index) => {
        const name = (step.name || "").toLowerCase().trim();
        const dist = step.distance || 0;
        
        // Smaller roads are allowed near start/end
        const isNearStartOrEnd = index < 2 || index >= totalSteps - 2;
        
        let multiplier = 1.0;
        
        const isHighway = name.includes('highway') || name.includes('bypass') || name.includes('expressway') || name.includes('nh ') || name.includes('sh ');
        const isRingRoad = name.includes('ring road') || name.includes('132 feet') || name.includes('132-feet');
        const isBridge = name.includes('bridge') || name.includes('flyover') || name.includes('overbridge');
        const isMajorRoad = name.includes('road') || name.includes('marg') || name.includes('path') || 
                            name.includes('sarkhej') || name.includes('gandhinagar') || name.includes('ashram') || 
                            name.includes('cg road') || name.includes('c.g.') || name.includes('drive in') || 
                            name.includes('nehru') || name.includes('subhash') || name.includes('ellis') || 
                            name.includes('gandhi') || name.includes('relief') || name.includes('naroda') || 
                            name.includes('narol') || name.includes('vasna') || name.includes('satellite') || 
                            name.includes('bodakdev') || name.includes('naranpura') || name.includes('gurukul');
        
        const isNarrowLane = name === "" || name.includes('lane') || name.includes('gali') || name.includes('pol') || name.includes('alley') || name.includes('street') || name.includes('unnamed');
        
        if (isHighway || isRingRoad || isBridge) {
            multiplier = 2.5; // Strong weight for highways/bridges/connectors
        } else if (isMajorRoad) {
            multiplier = 1.8; // High weight for major roads
        } else if (isNarrowLane) {
            if (isNearStartOrEnd) {
                multiplier = 0.9; // Allowed near start/end, mild penalty
            } else {
                multiplier = 0.1; // Heavy penalty for inner shortcuts in the middle
            }
        }
        
        totalScore += dist * multiplier;
        scoredDistance += dist;
    });
    
    return scoredDistance > 0 ? (totalScore / scoredDistance) : 0;
}

// Calculate safety score (less penalty is better)
function calculateSafetyScore(route) {
    const coordinates = route.geometry.coordinates; // Array of [lng, lat]
    let penalty = 0;
    
    if (window.mockReports && window.mockReports.length > 0) {
        window.mockReports.forEach(report => {
            const reportCoords = report.coords; // [lng, lat]
            
            // Check if any point on the route is within ~250 meters of the report
            for (let i = 0; i < coordinates.length; i++) {
                const dist = getDistance(coordinates[i], reportCoords);
                if (dist < 250) {
                    penalty += (report.confidenceScore * 150) * (1 - dist / 250);
                    break; // Apply penalty once per report
                }
            }
        });
    }
    
    return -penalty;
}

// Combined scoring based on active modes
function evaluateRoute(route) {
    let score = 0;
    
    if (window.safetyModeActive) {
        score += calculateSafetyScore(route); // negative penalties
    }
    
    if (window.preferMainRoadsActive) {
        score += calculateMainRoadScore(route) * 500; // e.g. positive points
    }
    
    return score;
}

// 2. Routing via OSRM
async function calculateAndDrawRoute(startStr, endStr) {
    document.getElementById('get-directions-btn').innerText = 'Calculating...';
    
    const isSameRoute = startStr === lastStartStr && endStr === lastEndStr;
    let startCoords, endCoords;
    
    if (isSameRoute && lastStartCoords && lastEndCoords) {
        startCoords = lastStartCoords;
        endCoords = lastEndCoords;
    } else {
        const startObj = await getCoordinates(startStr);
        await delay(1100); 
        const endObj = await getCoordinates(endStr);
        
        if (!startObj || !endObj) {
            document.getElementById('get-directions-btn').innerText = 'Get Directions';
            alert('Could not locate one or both of the provided locations. Try being more specific.');
            return;
        }
        
        startCoords = startObj.coords;
        endCoords = endObj.coords;
        
        lastStartStr = startStr;
        lastEndStr = endStr;
        lastStartCoords = startCoords;
        lastEndCoords = endCoords;
    }
    
    document.getElementById('get-directions-btn').innerText = 'Get Directions';
    clearMap();

    const elStart = document.createElement('div');
    elStart.className = 'route-marker-start';
    currentMarkers.push(new maplibregl.Marker({ element: elStart }).setLngLat(startCoords).addTo(map));

    const elEnd = document.createElement('div');
    elEnd.className = 'route-marker-end';
    currentMarkers.push(new maplibregl.Marker({ element: elEnd }).setLngLat(endCoords).addTo(map));

    const url = `https://router.project-osrm.org/route/v1/driving/${startCoords[0]},${startCoords[1]};${endCoords[0]},${endCoords[1]}?steps=true&geometries=geojson&overview=full&alternatives=true`;
    
    try {
        const res = await fetch(url);
        const data = await res.json();
        
        if (data.routes && data.routes.length > 0) {
            let mainRoute = data.routes[0];
            let altRoute = null;
            
            // If either mode is active, we score and select the best route
            if (window.safetyModeActive || window.preferMainRoadsActive) {
                // Rank all returned routes
                let rankedRoutes = data.routes.map(route => {
                    return {
                        route: route,
                        score: evaluateRoute(route)
                    };
                });
                
                // Sort by combined score descending
                rankedRoutes.sort((a, b) => b.score - a.score);
                
                mainRoute = rankedRoutes[0].route;
                
                // Draw next best/fastest route as alternative in gray
                if (data.routes.length > 1) {
                    altRoute = rankedRoutes[1].route;
                }
            }
            
            // Draw alternative gray route if active
            if (altRoute) {
                drawRouteLine(altRoute.geometry, 'route-alt', '#bdc1c6', 4, 0.6);
            } else {
                // Remove alt route layer/source if not active/present
                if (map.getSource('route-alt')) {
                    map.removeLayer('route-alt');
                    map.removeSource('route-alt');
                }
            }
            
            // Draw main route thicker and more prominent
            let mainColor = '#4285F4'; // Standard Google Maps blue
            let mainWidth = 6;
            let mainOpacity = 0.9;
            
            if (window.preferMainRoadsActive) {
                mainColor = '#1a73e8'; // Prominent Google Maps blue
                mainWidth = 8;
                mainOpacity = 0.95;
            } else if (window.safetyModeActive) {
                mainColor = '#1a73e8'; // Prominent Google Maps blue
                mainWidth = 8;
                mainOpacity = 0.95;
            }
            
            drawRouteLine(mainRoute.geometry, 'route-main', mainColor, mainWidth, mainOpacity);
            updateDirectionsPanel(mainRoute);
            
            const coordinates = mainRoute.geometry.coordinates;
            const bounds = coordinates.reduce((bounds, coord) => {
                return bounds.extend(coord);
            }, new maplibregl.LngLatBounds(coordinates[0], coordinates[0]));
            
            map.fitBounds(bounds, {
                padding: {top: 100, bottom: 100, left: 450, right: 100},
                animate: true,
                duration: 800
            });
        }
    } catch (e) {
        console.error('Routing error:', e);
        alert('An error occurred while calculating the route.');
    }
}

function drawRouteLine(geometry, id, color, width, opacity) {
    if (map.getSource(id)) {
        map.getSource(id).setData(geometry);
    } else {
        map.addLayer({
            id: id,
            type: 'line',
            source: {
                type: 'geojson',
                data: {
                    type: 'Feature',
                    properties: {},
                    geometry: geometry
                }
            },
            layout: {
                'line-join': 'round',
                'line-cap': 'round'
            },
            paint: {
                'line-color': color,
                'line-width': width,
                'line-opacity': opacity
            }
        });
    }
}

function updateDirectionsPanel(route) {
    document.getElementById('route-info').style.display = 'block';
    
    const timeMins = Math.round(route.duration / 60);
    const distKm = (route.distance / 1000).toFixed(1);
    
    let timeStr = timeMins >= 60 ? `${Math.floor(timeMins/60)} h ${timeMins%60} min` : `${timeMins} min`;
    
    document.getElementById('route-time').innerText = timeStr;
    document.getElementById('route-distance').innerText = `${distKm} km`;
    
    // Inject Safety Route Message
    const safetyNoteContainer = document.getElementById('safety-route-note');
    if (window.safetyModeActive) {
        safetyNoteContainer.innerHTML = `
            <div class="route-safety-expandable">
                <div class="route-safety-header" id="safety-expander">
                    <i class="fa-solid fa-shield-halved" style="color: #1a73e8; margin-top: 3px;"></i>
                    <div>
                        <strong style="color: #1a73e8; font-size: 14px; font-weight: 500;">Optimized using safety-related indicators.</strong>
                        <div style="color: #5f6368; font-size: 12px; margin-top:2px;">Why this route? <i class="fa-solid fa-chevron-down" style="font-size: 10px; margin-left: 4px;"></i></div>
                    </div>
                </div>
                <div class="route-safety-details" id="safety-details">
                    This route was selected based on community feedback to prioritize awareness:
                    <ul>
                        <li>Prioritizing better-lit roads</li>
                        <li>Avoiding recently flagged low-visibility stretches</li>
                        <li>Preferring main roads with moderate activity</li>
                        <li>Reducing isolated inner-lane routing when possible</li>
                    </ul>
                </div>
            </div>
        `;
        
        // Add toggle behavior
        document.getElementById('safety-expander').addEventListener('click', () => {
            const details = document.getElementById('safety-details');
            if (details.style.display === 'block') {
                details.style.display = 'none';
                document.querySelector('#safety-expander .fa-chevron-down').style.transform = 'rotate(0deg)';
            } else {
                details.style.display = 'block';
                document.querySelector('#safety-expander .fa-chevron-down').style.transform = 'rotate(180deg)';
            }
        });
        
    } else {
        safetyNoteContainer.innerHTML = '';
    }

    // Inject Prefer Main Roads Message
    const mainRoadsNoteContainer = document.getElementById('main-roads-route-note');
    if (window.preferMainRoadsActive) {
        mainRoadsNoteContainer.innerHTML = `
            <div class="main-roads-note-box">
                <i class="fa-solid fa-road"></i>
                <div class="main-roads-note-content">
                    <div class="main-roads-note-title">Prefer Main Roads Active</div>
                    Prioritizing wider primary roads and major connectors when possible. <span style="color: #70757a;">May slightly increase travel time.</span>
                </div>
            </div>
        `;
        mainRoadsNoteContainer.style.display = 'block';
    } else {
        mainRoadsNoteContainer.innerHTML = '';
        mainRoadsNoteContainer.style.display = 'none';
    }

    const instructionsContainer = document.getElementById('route-instructions');
    instructionsContainer.innerHTML = '';
    
    route.legs[0].steps.forEach(step => {
        const div = document.createElement('div');
        div.className = 'instruction-step';
        
        let distanceStr = step.distance > 0 ? (step.distance >= 1000 ? (step.distance / 1000).toFixed(1) + ' km' : Math.round(step.distance) + ' m') : '';

        let stepName = step.name || '';
        let formattedName = stepName;
        
        // Highlight major road names inside instructions if they exist
        if (stepName) {
            const lowerName = stepName.toLowerCase();
            const isMajor = lowerName.includes('highway') || lowerName.includes('bypass') || lowerName.includes('ring road') || lowerName.includes('bridge') || lowerName.includes('flyover') || lowerName.includes('road') || lowerName.includes('marg') || lowerName.includes('path') || lowerName.includes('expressway') || lowerName.includes('avenue') || lowerName.includes('overbridge');
            
            if (isMajor) {
                formattedName = `<span style="font-weight: 500; color: #202124;">${stepName}</span>`;
            }
        }

        let instructionText = stepName ? `Continue on ${formattedName}` : 'Continue straight';
        if (step.maneuver && step.maneuver.type) {
            let type = step.maneuver.type;
            let modifier = step.maneuver.modifier ? ` ${step.maneuver.modifier}` : '';
            if (type === 'turn') {
                instructionText = `Turn${modifier}${stepName ? ' onto ' + formattedName : ''}`;
            } else if (type === 'depart') {
                instructionText = `Head${modifier}${stepName ? ' on ' + formattedName : ''}`;
            } else if (type === 'arrive') {
                instructionText = `Arrive at destination`;
            }
        }

        div.innerHTML = `
            <div style="flex-grow: 1;">${instructionText}</div>
            <div class="dist">${distanceStr}</div>
        `;
        instructionsContainer.appendChild(div);
    });
}

initMap();

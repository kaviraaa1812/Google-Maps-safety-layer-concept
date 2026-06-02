// ==========================================
// SAFETY MODE MODULE
// ==========================================
window.safetyModeActive = false;
window.isReportingMode = false;
window.mockReports = [];

function initSafetyMode(map) {
    const toggleBtn = document.getElementById('safety-toggle-btn');
    const notification = document.getElementById('safety-notification');
    const exitNotification = document.getElementById('safety-exit-notification');
    let notifyTimeout;

    function showNotification(title, desc, sub, isExit = false) {
        clearTimeout(notifyTimeout);
        
        if (isExit) {
            notification.classList.remove('visible');
            exitNotification.classList.add('visible');
            notifyTimeout = setTimeout(() => {
                exitNotification.classList.remove('visible');
            }, 6000);
        } else {
            exitNotification.classList.remove('visible');
            document.getElementById('safety-notify-title').innerText = title;
            document.getElementById('safety-notify-desc').innerText = desc;
            document.getElementById('safety-notify-sub').innerText = sub || '';
            
            notification.classList.add('visible');
            notifyTimeout = setTimeout(() => {
                notification.classList.remove('visible');
            }, 6000);
        }
    }

    // Toggle Safety Route Mode
    toggleBtn.addEventListener('click', () => {
        window.safetyModeActive = !window.safetyModeActive;
        toggleBtn.classList.toggle('active', window.safetyModeActive);
        
        const directionsTop = document.querySelector('.directions-top');
        if (window.safetyModeActive) {
            directionsTop.classList.add('safety-mode');
            showNotification(
                "Safety Route Mode On", 
                "Routes are now optimized using safety-related indicators.", 
                "Reports are temporary, moderated, confidence-based, and do not label areas as dangerous."
            );
        } else {
            directionsTop.classList.remove('safety-mode');
            showNotification("", "", "", true); // Show exit notification
        }
        
        // Recalculate route if active
        const startStr = document.getElementById('start-input').value.trim();
        const endStr = document.getElementById('end-input').value.trim();
        if (startStr && endStr && document.getElementById('route-info').style.display === 'block') {
            document.getElementById('get-directions-btn').click();
        }
    });

    // Sidebar Interactions
    const sidebar = document.getElementById('sidebar');
    const menuBtn = document.getElementById('menu-btn');
    const closeSidebarBtn = document.getElementById('close-sidebar-btn');
    const suggestPatrolBtn = document.getElementById('menu-suggest-patrol');
    
    menuBtn.addEventListener('click', () => sidebar.classList.remove('closed'));
    closeSidebarBtn.addEventListener('click', () => sidebar.classList.add('closed'));

    // Report Area Flow
    const reportMenuItem = document.getElementById('menu-report-area');
    const reportModal = document.getElementById('report-modal');
    const closeReportBtn = document.getElementById('close-report-modal');
    const submitReportBtn = document.getElementById('submit-report-btn');
    let tempReportCoords = null;

    reportMenuItem.addEventListener('click', () => {
        sidebar.classList.add('closed'); 
        window.isReportingMode = true;
        document.getElementById('map').classList.add('reporting-mode');
        
        showNotification(
            "Reporting Mode Active", 
            "Click anywhere on the map to mark an area for community awareness.", 
            "Your feedback improves routing quality."
        );
    });

    closeReportBtn.addEventListener('click', () => reportModal.style.display = 'none');

    // Listen for map clicks in reporting mode
    map.on('click', (e) => {
        if (window.isReportingMode) {
            tempReportCoords = e.lngLat;
            window.isReportingMode = false;
            document.getElementById('map').classList.remove('reporting-mode');
            notification.classList.remove('visible');
            
            reportModal.style.display = 'block';
            document.getElementById('report-desc').value = '';
        }
    });

    submitReportBtn.addEventListener('click', () => {
        if (!tempReportCoords) return;
        
        const type = document.getElementById('report-type').value;
        const desc = document.getElementById('report-desc').value;
        const count = Math.floor(Math.random() * 20) + 1; // Simulated independent reports
        
        let confidenceLvl = 'Low';
        let confidenceScore = 1; // 1: info, 2: moderate, 3: high review
        
        if (count >= 15) { confidenceLvl = 'High'; confidenceScore = 3; }
        else if (count >= 5) { confidenceLvl = 'Medium'; confidenceScore = 2; }
        
        const report = {
            id: Date.now(),
            coords: [tempReportCoords.lng, tempReportCoords.lat],
            type,
            desc,
            count,
            confidenceLvl,
            confidenceScore,
            daysAgo: Math.floor(Math.random() * 5) + 1
        };
        window.mockReports.push(report);
        
        reportModal.style.display = 'none';
        addReportMarker(report, map);
        
        showNotification(
            "Report Submitted", 
            "Thank you for contributing to community awareness.", 
            "Reports are reviewed and temporarily influence safety-aware routing."
        );
        
        checkTotalReports();
    });
    
    // Patrolling Suggestion
    const patrolModal = document.getElementById('patrol-modal');
    suggestPatrolBtn.addEventListener('click', () => {
        sidebar.classList.add('closed');
        patrolModal.style.display = 'block';
        document.getElementById('patrol-desc').value = '';
        const areaInput = document.getElementById('patrol-area-input');
        if (areaInput) areaInput.value = '';
    });
    
    document.getElementById('close-patrol-modal').addEventListener('click', () => patrolModal.style.display = 'none');
    document.getElementById('submit-patrol-btn').addEventListener('click', () => {
        patrolModal.style.display = 'none';
        showNotification(
            "Thank you for your feedback.", 
            "This area may receive additional review or attention based on repeated community reports.", 
            "Community suggestions help improve awareness-based routing."
        );
    });
    
    function checkTotalReports() {
        const hasHighConcern = window.mockReports.some(r => r.count > 10 || r.confidenceScore >= 2);
        if (hasHighConcern) {
            suggestPatrolBtn.style.display = 'flex';
        } else {
            suggestPatrolBtn.style.display = 'none';
        }
    }

    loadInitialMockReports(map);
    checkTotalReports();
}

function addReportMarker(report, map) {
    const el = document.createElement('div');
    
    if (report.confidenceScore === 3) el.className = 'report-marker-high';
    else if (report.confidenceScore === 2) el.className = 'report-marker-mod';
    else el.className = 'report-marker-low';
    
    let infoHtml = `
        <div style="font-family: Roboto, sans-serif; font-size: 13px; padding: 5px;">
            <b style="font-size: 14px; color: #202124;">Community Concern</b><br>
            <span style="color:#5f6368;">${report.type}</span><br>
            <div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid #e8eaed; color: #3c4043; font-size: 12px; line-height: 1.4;">
                <div><b>Community confidence:</b> ${report.confidenceLvl}</div>
                <div>Based on ${report.count} independent reports</div>
                <div style="color: #70757a;">Last verified ${report.daysAgo} days ago</div>
            </div>
    `;
    
    if (report.confidenceScore === 3) {
        infoHtml += `<div style="margin-top: 8px; color:#d93025; font-size: 11px; font-weight: 500;">Repeated reports / Under review</div>`;
    }
    infoHtml += `</div>`;
    
    new maplibregl.Marker({ element: el })
        .setLngLat(report.coords)
        .setPopup(new maplibregl.Popup({ offset: 15 }).setHTML(infoHtml))
        .addTo(map);
}

function loadInitialMockReports(map) {
    const mockData = [
        { id: 1, coords: [72.56, 23.03], type: 'Limited visibility', count: 3, confidenceLvl: 'Low', confidenceScore: 1, daysAgo: 2 },
        { id: 2, coords: [72.58, 23.01], type: 'Low activity area', count: 8, confidenceLvl: 'Medium', confidenceScore: 2, daysAgo: 4 },
        { id: 3, coords: [72.54, 23.04], type: 'Additional caution suggested', count: 18, confidenceLvl: 'High', confidenceScore: 3, daysAgo: 1 },
        { id: 4, coords: [72.57, 23.02], type: 'Infrastructure concern', count: 6, confidenceLvl: 'Medium', confidenceScore: 2, daysAgo: 3 }
    ];
    
    mockData.forEach(r => {
        window.mockReports.push(r);
        addReportMarker(r, map);
    });
}

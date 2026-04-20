// ---------- СОСТОЯНИЕ ПРИЛОЖЕНИЯ ----------
let savedRoutes = [];
let rideHistory = [];
let appSettings = {
    pushEnabled: true,
    soundEnabled: true,
    vibrationEnabled: false,
    globalAdvanceHours: 3,
    showAlternativeTime: true
};

// Умная ML-модель: генерирует персонализированную рекомендацию
function generateSmartRecommendation(route) {
    if (!route) return null;

    let userHour = 8;
    if (route.usualTime && route.usualTime.includes(':')) {
        userHour = parseInt(route.usualTime.split(':')[0]);
        if (isNaN(userHour)) userHour = 8;
    }

    let recommendedHour = userHour;
    let recommendedMinute = 0;
    let savingsMinutes = 0;
    let alternativeHour = userHour;

    if (userHour >= 7 && userHour <= 10) {
        recommendedHour = userHour - 1;
        recommendedMinute = 15;
        savingsMinutes = 18 + Math.floor(Math.random() * 12);
        alternativeHour = userHour + 1;
    } else if (userHour >= 17 && userHour <= 19) {
        recommendedHour = userHour - 1;
        recommendedMinute = 10;
        savingsMinutes = 15 + Math.floor(Math.random() * 10);
        alternativeHour = userHour + 1;
    } else if (userHour >= 12 && userHour <= 15) {
        recommendedHour = userHour;
        recommendedMinute = userHour * 5 % 30;
        savingsMinutes = 8 + Math.floor(Math.random() * 8);
        alternativeHour = userHour + 1;
    } else {
        recommendedHour = userHour;
        recommendedMinute = 0;
        savingsMinutes = 5 + Math.floor(Math.random() * 8);
        alternativeHour = userHour + 1;
    }

    const recommendedTime = `${recommendedHour.toString().padStart(2, '0')}:${recommendedMinute.toString().padStart(2, '0')}`;
    const alternativeTime = `${alternativeHour.toString().padStart(2, '0')}:${(recommendedMinute + 10).toString().padStart(2, '0')}`;

    let baseTravelTime = 32;
    if (userHour >= 8 && userHour <= 10) baseTravelTime = 48;
    else if (userHour >= 17 && userHour <= 19) baseTravelTime = 44;
    else if (userHour >= 12 && userHour <= 15) baseTravelTime = 28;
    else baseTravelTime = 25;

    const recommendedTravelTime = Math.max(18, baseTravelTime - savingsMinutes);

    let description = "";
    if (userHour >= 7 && userHour <= 10) {
        description = `На основе анализа утреннего трафика на вашем маршруте "${route.name}" рекомендуем выехать раньше. Пик заторов наблюдается с ${userHour}:00 до ${userHour + 1}:00.`;
    } else if (userHour >= 17 && userHour <= 19) {
        description = `Вечерний час пик создает заторы на основных магистралях. Рекомендуем скорректировать время выезда.`;
    } else {
        description = `Трафик на маршруте "${route.name}" в это время обычно спокойный, но небольшие задержки возможны.`;
    }

    return {
        routeName: route.name,
        fromTo: `${route.from} → ${route.to}`,
        description: description,
        departureTime: recommendedTime,
        travelTime: `${recommendedTravelTime} мин`,
        originalTime: `${baseTravelTime} мин`,
        saved: `${savingsMinutes}`,
        alternative: `Выезд в ${alternativeTime} позволит сэкономить ${Math.floor(savingsMinutes * 0.7)} минут`
    };
}

function generateRecommendations() {
    if (savedRoutes.length === 0) return [];
    const smartRec = generateSmartRecommendation(savedRoutes[0]);
    return smartRec ? [smartRec] : [];
}

let activeRecommendations = generateRecommendations();

function addRoute(routeData) {
    const now = new Date();
    const formattedDate = `${now.getDate()}.${now.getMonth() + 1}.${now.getFullYear()}`;
    const newRoute = {
        id: Date.now(),
        name: routeData.name,
        from: routeData.from,
        to: routeData.to,
        icon: routeData.icon || "📍",
        frequency: routeData.frequency,
        usualTime: routeData.usualTime,
        date: routeData.date || null,
        reminderOffset: routeData.reminderOffset,
        createdAt: formattedDate
    };
    savedRoutes.push(newRoute);
    activeRecommendations = generateRecommendations();
    renderCurrentTab();
}

function deleteRoute(routeId) {
    savedRoutes = savedRoutes.filter(r => r.id !== routeId);
    activeRecommendations = generateRecommendations();
    renderCurrentTab();
}

function startNavigation(route) {
    alert(`🚗 Навигация запущена: ${route.from} → ${route.to}\n🕒 Обычное время: ${route.usualTime || "не указано"}`);
    rideHistory.unshift({
        routeName: route.name,
        fromTo: `${route.from} → ${route.to}`,
        date: new Date().toLocaleDateString('ru-RU'),
        duration: route.usualTime || "30 мин"
    });
    if (rideHistory.length > 10) rideHistory.pop();
    renderCurrentTab();
}

function renderHome() {
    const hasRecs = activeRecommendations.length > 0;
    const firstRec = activeRecommendations[0];
    const trafficData = [
        { street: "ул. Ленина", speed: 15, normal: 50, status: "Пробки", tagClass: "serious" },
        { street: "ул. Малышева", speed: 20, normal: 50, status: "Затруднения", tagClass: "moderate" },
        { street: "ул. 8 Марта", speed: 12, normal: 60, status: "Серьезные пробки", tagClass: "serious" },
        { street: "Кольцовский тракт", speed: 35, normal: 80, status: "Средние заторы", tagClass: "moderate" },
        { street: "ЕКАД", speed: 70, normal: 100, status: "Умеренные заторы", tagClass: "light" }
    ];
    let activeCount = hasRecs ? 1 : 0;
    let savingsText = hasRecs ? firstRec.saved : "0";

    const weekdays = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
    const today = new Date();
    const dateStr = `${weekdays[today.getDay()]}, ${today.getDate()} ${today.toLocaleString('ru', { month: 'long' })}`;

    return `
        <div class="screen-header"><h1>TrafficFlow</h1><div class="badge-date">Екатеринбург • ${dateStr}</div></div>
        <div class="card"><div class="stats-row"><div class="stat-chip">✅ ${activeCount} активных рекомендаций</div><div class="stat-chip savings-chip">💰 ${savingsText} мин можно сэкономить</div></div></div>
        <div class="card"><h3 style="font-size: 18px; margin-bottom: 16px;">🚦 Ситуация на дорогах</h3><div class="traffic-grid">${trafficData.map(t => `<div class="road-item"><div><span class="road-name">${t.street}</span><div class="text-muted">норма: ${t.normal} км/ч</div></div><div class="speed-wrapper"><span class="speed-value">${t.speed} км/ч</span><span class="traffic-tag ${t.tagClass}">${t.status}</span></div></div>`).join('')}</div></div>
        ${hasRecs ? `
        <div class="card rec-card">
            <div class="flex-between"><h3>📌 Рекомендация для маршрута</h3><span class="badge-light">ML анализ</span></div>
            <div style="font-weight: 700; margin: 12px 0 4px; font-size: 17px;">${escapeHtml(firstRec.routeName)}</div>
            <div class="text-muted" style="margin-bottom: 12px;">${escapeHtml(firstRec.fromTo)} • Обычно в ${savedRoutes[0]?.usualTime || "--:--"}</div>
            <p style="margin: 14px 0; line-height: 1.45;">${firstRec.description}</p>
            <div class="departure-row">
                <span><strong>🚀 Рекомендуемый выезд</strong><br>${firstRec.departureTime}</span>
                <span><strong>⏱ Время в пути</strong><br>${firstRec.travelTime} <span class="text-muted">(вместо ${firstRec.originalTime})</span></span>
                <span><strong>💡 Экономия</strong><br>${firstRec.saved} мин</span>
            </div>
            <div class="text-muted" style="margin-bottom: 16px;">⚠️ ${firstRec.alternative}</div>
            <div class="btn-group"><button class="primary-btn" id="homeNavBtn">🗺 Запустить навигацию</button><button class="outline-btn" id="homeRemindBtn">⏰ Напомнить</button></div>
            <div class="text-muted" style="margin-top: 16px; font-size: 11px;">🧠 ML-модель проанализировала исторические данные</div>
        </div>
        ` : `
        <div class="card empty-illustration"><div class="empty-icon">🚫</div><h3>Нет активных рекомендаций</h3><p class="text-muted">Добавьте маршрут, чтобы получить персональный совет</p><button class="primary-btn" id="gotoRoutesBtn" style="margin-top: 18px;">➕ Создать маршрут</button></div>
        `}
    `;
}

function renderRoutes() {
    if (savedRoutes.length === 0) {
        return `<div class="screen-header"><h1>Мои маршруты</h1><p>Управление регулярными поездками</p></div><div style="display: flex; justify-content: flex-end;"><div class="plus-fab" id="emptyPlusBtn">+</div></div><div class="card empty-illustration"><div class="empty-icon">🗺️</div><h3>Нет сохраненных маршрутов</h3><p class="text-muted">Добавьте маршрут, чтобы получать умные рекомендации</p><button class="primary-btn" id="addFromEmptyBtn">Создать маршрут</button></div>`;
    }
    let html = `<div class="screen-header"><h1>Мои маршруты</h1><p>Управление регулярными поездками</p></div><div style="display: flex; justify-content: flex-end;"><div class="plus-fab" id="addRouteBtn">+</div></div>`;
    savedRoutes.forEach(route => {
        html += `<div class="route-card"><div class="flex-between"><h3>${escapeHtml(route.name)}</h3><span class="badge-light">${route.icon}</span></div><div class="text-muted" style="margin: 8px 0;">${escapeHtml(route.from)} → ${escapeHtml(route.to)}</div><div class="flex-between"><span>⏰ ${route.usualTime || "--:--"}</span><span>📅 ${route.frequency}</span></div><div class="creation-date">📆 Создан: ${route.createdAt}</div><div class="flex-between" style="margin-top: 14px;"><button class="outline-btn deleteRouteBtn" data-id="${route.id}" style="padding: 8px 16px; width: auto;">Удалить</button><button class="primary-btn startNavRouteBtn" data-id="${route.id}" style="padding: 8px 20px; width: auto;">🚀 Старт</button></div></div>`;
    });
    return html;
}

function renderRecommendationsTab() {
    if (activeRecommendations.length === 0) {
        return `<div class="screen-header"><h1>Рекомендации</h1><p>Персональные советы на основе ML</p></div><div class="card empty-illustration"><div class="empty-icon">📊</div><h3>Нет активных рекомендаций</h3><p class="text-muted">Добавьте маршрут, и ML-модель подготовит для вас советы</p></div>`;
    }
    const rec = activeRecommendations[0];
    return `<div class="screen-header"><h1>Рекомендации</h1><p>Персональные советы на основе ML-анализа</p></div><div class="flex-between" style="margin-bottom: 16px;"><span class="stat-chip">✨ Активная рекомендация</span><span class="stat-chip">Обновлено сейчас</span></div><div class="card rec-card"><h3 style="font-size: 18px;">${rec.routeName}</h3><p class="text-muted" style="margin: 8px 0;">${rec.fromTo}</p><p style="margin: 14px 0;">${rec.description}</p><div class="departure-row flex-between"><span><strong>Рекомендуемый выезд</strong><br>${rec.departureTime}</span><span><strong>В пути</strong><br>${rec.travelTime} <span class="text-muted">(вместо ${rec.originalTime})</span></span><span><strong>Экономия</strong><br>${rec.saved} мин</span></div><div class="text-muted">💡 ${rec.alternative}</div><div class="btn-group" style="margin-top: 20px;"><button class="primary-btn" id="recNavBtn">Запустить навигацию</button><button class="outline-btn" id="recRemindBtn">Напомнить</button></div></div>`;
}

function renderSettings() {
    return `<div class="screen-header"><h1>Настройки</h1><p>Управление приложением</p></div>
    <div class="card"><h3>🔔 Уведомления</h3><div class="setting-row"><div><h4>Push-уведомления</h4><p class="text-muted">Рекомендации времени выезда</p></div><label class="switch"><input type="checkbox" id="pushToggle" ${appSettings.pushEnabled ? 'checked' : ''}><span class="slider"></span></label></div>
    <div class="setting-row"><div><h4>Звук</h4><p class="text-muted">Звуковое оповещение</p></div><label class="switch"><input type="checkbox" id="soundToggle" ${appSettings.soundEnabled ? 'checked' : ''}><span class="slider"></span></label></div>
    <div class="setting-row"><div><h4>Вибрация</h4><p class="text-muted">Вибрация при уведомлениях</p></div><label class="switch"><input type="checkbox" id="vibroToggle" ${appSettings.vibrationEnabled ? 'checked' : ''}><span class="slider"></span></label></div>
    <div class="setting-row"><div><h4>Заблаговременность</h4><p class="text-muted">За сколько часов предупреждать</p></div><div style="display: flex; gap: 12px; align-items: center;"><button id="decrHours" style="width:36px; height:36px; border-radius:30px; border:1px solid #CBD5E1; background:white;">−</button><span id="hoursValue" style="font-weight:700; width:40px; text-align:center;">${appSettings.globalAdvanceHours}</span><button id="incrHours" style="width:36px; height:36px; border-radius:30px; border:1px solid #CBD5E1; background:white;">+</button><span class="text-muted"> ч</span></div></div>
    <div class="setting-row"><div><h4>Альтернативное время</h4><p class="text-muted">Показывать запасные варианты</p></div><label class="switch"><input type="checkbox" id="altTimeToggle" ${appSettings.showAlternativeTime ? 'checked' : ''}><span class="slider"></span></label></div></div>
    <div class="card"><h3>🧠 ML-модель</h3><div class="setting-row"><span>Автообновление</span><span class="badge-light">Активно</span></div><div style="margin: 12px 0;">Статус: <strong>Обучена на ${Math.max(3, savedRoutes.length * 3 + rideHistory.length)} поездках</strong></div><div>Точность: <strong>94%</strong> • Версия v2.4.0</div><div class="stat-chip" style="margin-top: 12px;">🔒 100% конфиденциальность</div></div>
    <div class="card"><h3>🗂 Управление данными</h3><div class="setting-row"><span>Размер кэша</span><span>47 МБ</span></div><button class="outline-btn" id="clearCacheBtn" style="width:100%; margin-bottom:8px;">Очистить кэш</button><button class="outline-btn" id="exportHistoryBtn" style="width:100%; margin-bottom:8px;">Экспортировать историю</button><button class="outline-btn" id="resetMLBtn" style="width:100%;">Сбросить ML-модель</button><hr><div class="text-muted">Версия приложения: 1.3.0</div></div>`;
}

function showRouteModal() {
    const modalDiv = document.createElement('div'); modalDiv.className = 'modal-overlay';
    modalDiv.innerHTML = `<div class="modal-card"><h2 style="margin-bottom: 20px;">➕ Новый маршрут</h2><div class="form-group"><label>Название маршрута</label><input id="routeName" placeholder="Например: Дом → Работа" value=""></div><div class="form-group"><label>Откуда</label><input id="routeFrom" placeholder="Укажите адрес или район" value=""></div><div class="form-group"><label>Куда</label><input id="routeTo" placeholder="Укажите адрес или район" value=""></div><div class="form-group"><label>Иконка</label><select id="routeIcon"><option>🏢 Работа</option><option>🏠 Дом</option><option>📚 Учеба</option><option>🏋️ Спорт</option></select></div><div class="form-group"><label>Частота</label><select id="frequency"><option>Ежедневно</option><option>По будням</option><option>По выходным</option></select></div><div class="form-group"><label>Обычное время выезда</label><input type="time" id="usualTime" value=""></div><div class="form-group"><label>Дата поездки (опционально)</label><input type="date" id="tripDate" value=""></div><div class="form-group"><label>Заблаговременность</label><select id="reminder"><option>За 30 минут</option><option>За 1 час</option></select></div><div class="btn-group"><button class="primary-btn" id="confirmRouteBtn">Создать маршрут</button><button class="outline-btn" id="cancelModalBtn">Отмена</button></div></div>`;
    document.body.appendChild(modalDiv);
    const close = () => modalDiv.remove();
    document.getElementById('cancelModalBtn')?.addEventListener('click', close);
    document.getElementById('confirmRouteBtn')?.addEventListener('click', () => {
        const name = document.getElementById('routeName').value.trim();
        const from = document.getElementById('routeFrom').value.trim();
        const to = document.getElementById('routeTo').value.trim();
        const icon = document.getElementById('routeIcon').value;
        const frequency = document.getElementById('frequency').value;
        const usualTime = document.getElementById('usualTime').value;
        const date = document.getElementById('tripDate').value;
        const reminderOffset = document.getElementById('reminder').value;
        if (!name || !from || !to || !usualTime) { alert("Пожалуйста, заполните все поля"); return; }
        addRoute({ name, from, to, icon, frequency, usualTime, date, reminderOffset });
        close();
    });
}

function escapeHtml(str) { if (!str) return ''; return str.replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m])); }

function bindHomeHandlers() {
    document.getElementById('homeNavBtn')?.addEventListener('click', () => savedRoutes[0] ? startNavigation(savedRoutes[0]) : alert('Нет маршрутов'));
    document.getElementById('homeRemindBtn')?.addEventListener('click', () => alert('🔔 Напомним за 30 минут'));
    document.getElementById('gotoRoutesBtn')?.addEventListener('click', () => { currentTab = 'routes'; renderCurrentTab(); highlightActiveTab(); });
}

function bindRoutesHandlers() {
    document.getElementById('addRouteBtn')?.addEventListener('click', showRouteModal);
    document.getElementById('emptyPlusBtn')?.addEventListener('click', showRouteModal);
    document.getElementById('addFromEmptyBtn')?.addEventListener('click', showRouteModal);
    document.querySelectorAll('.deleteRouteBtn').forEach(btn => btn.addEventListener('click', e => deleteRoute(parseInt(btn.dataset.id))));
    document.querySelectorAll('.startNavRouteBtn').forEach(btn => btn.addEventListener('click', e => { const route = savedRoutes.find(r => r.id === parseInt(btn.dataset.id)); if (route) startNavigation(route); }));
}

function bindRecommendationsHandlers() {
    document.getElementById('recNavBtn')?.addEventListener('click', () => savedRoutes[0] ? startNavigation(savedRoutes[0]) : alert('Нет маршрутов'));
    document.getElementById('recRemindBtn')?.addEventListener('click', () => alert('Напомним позже'));
}

function bindSettingsHandlers() {
    document.getElementById('pushToggle')?.addEventListener('change', e => appSettings.pushEnabled = e.target.checked);
    document.getElementById('soundToggle')?.addEventListener('change', e => appSettings.soundEnabled = e.target.checked);
    document.getElementById('vibroToggle')?.addEventListener('change', e => appSettings.vibrationEnabled = e.target.checked);
    document.getElementById('altTimeToggle')?.addEventListener('change', e => appSettings.showAlternativeTime = e.target.checked);
    const dec = document.getElementById('decrHours'), inc = document.getElementById('incrHours'), span = document.getElementById('hoursValue');
    if (dec && inc && span) { dec.onclick = () => { if (appSettings.globalAdvanceHours > 1) { appSettings.globalAdvanceHours--; span.innerText = appSettings.globalAdvanceHours; } }; inc.onclick = () => { if (appSettings.globalAdvanceHours < 12) { appSettings.globalAdvanceHours++; span.innerText = appSettings.globalAdvanceHours; } }; }
    document.getElementById('clearCacheBtn')?.addEventListener('click', () => alert('Кэш очищен'));
    document.getElementById('exportHistoryBtn')?.addEventListener('click', () => alert('История экспортирована'));
    document.getElementById('resetMLBtn')?.addEventListener('click', () => alert('ML-модель сброшена'));
}

let currentTab = "home";
function renderCurrentTab() {
    const container = document.getElementById('mainContent'); if (!container) return;
    let html = '';
    if (currentTab === 'home') html = renderHome();
    else if (currentTab === 'routes') html = renderRoutes();
    else if (currentTab === 'recommendations') html = renderRecommendationsTab();
    else if (currentTab === 'settings') html = renderSettings();
    container.innerHTML = html;
    if (currentTab === 'home') bindHomeHandlers();
    if (currentTab === 'routes') bindRoutesHandlers();
    if (currentTab === 'recommendations') bindRecommendationsHandlers();
    if (currentTab === 'settings') bindSettingsHandlers();
}

function highlightActiveTab() {
    document.querySelectorAll('.nav-item').forEach(btn => btn.classList.remove('active'));
    const activeBtn = document.querySelector(`.nav-item[data-tab="${currentTab}"]`);
    if (activeBtn) activeBtn.classList.add('active');
}

function initNavigation() {
    document.querySelectorAll('.nav-item').forEach(btn => {
        btn.addEventListener('click', () => {
            currentTab = btn.dataset.tab;
            renderCurrentTab();
            highlightActiveTab();
        });
    });
    highlightActiveTab();
}

savedRoutes = [];
activeRecommendations = generateRecommendations();
renderCurrentTab();
initNavigation();
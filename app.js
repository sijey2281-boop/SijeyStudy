const defaultData = {
    theme: 'dark',
    prepMinutes: 90,
    progressMode: 'semester',
    icalUrl: '',
    subjects: ['Высшая математика', 'Русский язык', 'Физика'],
    lessons: {
        [getDateStr(0)]: [
            { id: 1, time: "08:00", endTime: "09:35", title: "Физика (лек)", room: "5 корпус, 240/5", skipped: false, hasDebt: false, homework: "" },
            { id: 2, time: "09:45", endTime: "11:20", title: "Русский язык (практ)", room: "4 корпус, 222/4", skipped: false, hasDebt: false, homework: "" },
            { id: 3, time: "11:30", endTime: "13:05", title: "Информатика (лаб)", room: "4 корпус, 117/4", skipped: false, hasDebt: false, homework: "" }
        ]
    }
};

let appData = JSON.parse(localStorage.getItem('sijeyStudy_v2')) || defaultData;
if (!appData.subjects) appData.subjects = [];

let currentDateOffset = 0;
let selectedLessonId = null;
let currentArchiveSubject = null;

function getDateStr(offset = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function formatDisplayDate(offset) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const options = { weekday: 'long', day: 'numeric', month: 'short' };
    let str = d.toLocaleDateString('ru-RU', options);
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function saveData() {
    localStorage.setItem('sijeyStudy_v2', JSON.stringify(appData));
}

function getLessonTypeInfo(title) {
    const lower = title.toLowerCase();
    if (lower.includes('(лаб)') || lower.includes('лаборатор')) {
        return { code: 'lab', label: 'Лабораторная' };
    }
    if (lower.includes('(практ)') || lower.includes('практик')) {
        return { code: 'pract', label: 'Практика' };
    }
    if (lower.includes('(лек)') || lower.includes('лекц')) {
        return { code: 'lec', label: 'Лекция' };
    }
    return { code: 'pract', label: 'Занятие' };
}

function getCleanSubjectName(title) {
    return title.replace(/\s*\((лек|практ|лаб)\)\s*$/i, '').trim();
}

function applyTheme() {
    const themeBtn = document.getElementById('theme-toggle');
    if (appData.theme === 'light') {
        document.body.classList.add('light-theme');
        themeBtn.textContent = '☀️ Светлая';
    } else {
        document.body.classList.remove('light-theme');
        themeBtn.textContent = '🌙 Тёмная';
    }
}

document.getElementById('theme-toggle').onclick = () => {
    appData.theme = appData.theme === 'dark' ? 'light' : 'dark';
    saveData();
    applyTheme();
};

// Кнопка "Автор" в шапке
document.getElementById('open-author-btn').onclick = () => {
    document.getElementById('author-modal').classList.add('active');
};
document.getElementById('close-author-modal').onclick = () => {
    document.getElementById('author-modal').classList.remove('active');
};

function render() {
    applyTheme();
    const dateKey = getDateStr(currentDateOffset);
    document.getElementById('current-date').textContent = formatDisplayDate(currentDateOffset);
    
    const dayLessons = appData.lessons[dateKey] || [];
    const listEl = document.getElementById('schedule-list');
    listEl.innerHTML = '';

    if (dayLessons.length === 0) {
        listEl.innerHTML = `<div style="text-align:center; color:var(--text-muted); margin-top:40px;">На этот день пар нет 🎉</div>`;
    } else {
        dayLessons.sort((a, b) => a.time.localeCompare(b.time)).forEach(lesson => {
            const typeInfo = getLessonTypeInfo(lesson.title);
            const card = document.createElement('div');
            card.className = `lesson-card type-${typeInfo.code} ${lesson.skipped ? 'skipped' : ''}`;
            card.innerHTML = `
                <div class="lesson-time">${lesson.time} – ${lesson.endTime} • ${lesson.room || 'ауд. не указ.'}</div>
                <div class="lesson-title">${lesson.title}</div>
                ${lesson.homework ? `<div class="lesson-hw-preview">📝 ${lesson.homework}</div>` : ''}
                <div class="lesson-badges">
                    <span class="badge type-${typeInfo.code}">${typeInfo.label}</span>
                    ${lesson.skipped ? '<span class="badge">Прогул</span>' : ''}
                    ${lesson.hasDebt ? '<span class="badge">🔥 Долг</span>' : ''}
                    ${lesson.homework ? '<span class="badge hw">Есть ДЗ</span>' : ''}
                </div>
            `;
            card.onclick = () => openLessonModal(lesson.id);
            listEl.appendChild(card);
        });
    }

    updateDebtsCount();
    updateAlarmWidget(dayLessons);
    updateProgressWidget();
}

document.getElementById('prev-day').onclick = () => { currentDateOffset--; render(); };
document.getElementById('next-day').onclick = () => { currentDateOffset++; render(); };

function updateDebtsCount() {
    let count = 0;
    Object.values(appData.lessons).forEach(dayList => {
        dayList.forEach(lesson => { if (lesson.hasDebt) count++; });
    });
    document.getElementById('debts-count').textContent = count;
}

function openLessonModal(id) {
    selectedLessonId = id;
    const dateKey = getDateStr(currentDateOffset);
    const lesson = appData.lessons[dateKey].find(l => l.id === id);

    document.getElementById('modal-lesson-title').textContent = lesson.title;
    document.getElementById('modal-lesson-time').textContent = `${lesson.time} – ${lesson.endTime} (${lesson.room || 'ауд. не указ.'})`;

    const skipBtn = document.getElementById('toggle-skip-btn');
    const debtBtn = document.getElementById('toggle-debt-btn');

    skipBtn.className = `toggle-btn ${lesson.skipped ? 'active-skip' : ''}`;
    skipBtn.textContent = lesson.skipped ? '✅ Вернуть пару (Не прогуливаю)' : '🏃‍♂️ Прогулять пару';

    debtBtn.className = `toggle-btn ${lesson.hasDebt ? 'active-debt' : ''}`;
    debtBtn.textContent = lesson.hasDebt ? '✅ Долг закрыт (Убрать)' : '🔥 Повесить долг (Хвост)';

    document.getElementById('lesson-hw-input').value = lesson.homework || '';
    document.getElementById('lesson-modal').classList.add('active');
}

document.getElementById('close-modal').onclick = () => document.getElementById('lesson-modal').classList.remove('active');

document.getElementById('toggle-skip-btn').onclick = () => {
    const dateKey = getDateStr(currentDateOffset);
    const lesson = appData.lessons[dateKey].find(l => l.id === selectedLessonId);
    lesson.skipped = !lesson.skipped;
    saveData();
    openLessonModal(selectedLessonId);
    render();
};

document.getElementById('toggle-debt-btn').onclick = () => {
    const dateKey = getDateStr(currentDateOffset);
    const lesson = appData.lessons[dateKey].find(l => l.id === selectedLessonId);
    lesson.hasDebt = !lesson.hasDebt;
    saveData();
    openLessonModal(selectedLessonId);
    render();
};

document.getElementById('save-hw-btn').onclick = () => {
    const dateKey = getDateStr(currentDateOffset);
    const lesson = appData.lessons[dateKey].find(l => l.id === selectedLessonId);
    lesson.homework = document.getElementById('lesson-hw-input').value.trim();
    saveData();
    document.getElementById('lesson-modal').classList.remove('active');
    render();
};

document.getElementById('delete-lesson-btn').onclick = () => {
    const dateKey = getDateStr(currentDateOffset);
    appData.lessons[dateKey] = appData.lessons[dateKey].filter(l => l.id !== selectedLessonId);
    saveData();
    document.getElementById('lesson-modal').classList.remove('active');
    render();
};
function updateAlarmWidget(dayLessons) {
    const alarmTimeEl = document.getElementById('alarm-time');
    const alarmSubEl = document.getElementById('alarm-sub');
    document.getElementById('prep-time').value = appData.prepMinutes;

    const activeLessons = dayLessons.filter(l => !l.skipped).sort((a, b) => a.time.localeCompare(b.time));
    if (activeLessons.length === 0) {
        alarmTimeEl.textContent = "Спим! 😴";
        alarmSubEl.textContent = "Пар нет или все прогуляны";
        return;
    }

    const firstLesson = activeLessons[0];
    const [hours, minutes] = firstLesson.time.split(':').map(Number);
    let totalMinutes = hours * 60 + minutes - appData.prepMinutes;
    if (totalMinutes < 0) totalMinutes += 24 * 60;

    const alarmH = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
    const alarmM = String(totalMinutes % 60).padStart(2, '0');

    alarmTimeEl.textContent = `${alarmH}:${alarmM}`;
    alarmSubEl.textContent = `к паре «${firstLesson.title}» (${firstLesson.time})`;
}

document.getElementById('prep-time').onchange = (e) => {
    appData.prepMinutes = Number(e.target.value);
    saveData();
    render();
};

function updateProgressWidget() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();

    let startDate, endDate, titleText;
    const academicStartYear = month >= 8 ? year : year - 1;

    if (appData.progressMode === 'semester') {
        if (month >= 8 && month <= 11) {
            startDate = new Date(academicStartYear, 8, 1);
            endDate = new Date(academicStartYear, 11, 30);
            titleText = "🎓 Прогресс 1-го семестра";
        } else {
            startDate = new Date(academicStartYear + 1, 0, 12);
            endDate = new Date(academicStartYear + 1, 5, 30);
            titleText = "🎓 Прогресс 2-го семестра";
        }
    } else {
        startDate = new Date(academicStartYear, 8, 1);
        endDate = new Date(academicStartYear + 1, 5, 30);
        titleText = "📚 Весь учебный год";
    }

    const totalMs = endDate - startDate;
    const passedMs = now - startDate;
    const remainingMs = endDate - now;

    let percent = Math.round((passedMs / totalMs) * 100);
    percent = Math.max(0, Math.min(100, percent));

    const daysLeft = Math.max(0, Math.ceil(remainingMs / (1000 * 60 * 60 * 24)));

    document.getElementById('progress-title').textContent = titleText;
    document.getElementById('progress-percent').textContent = `${percent}%`;
    document.getElementById('progress-bar-fill').style.width = `${percent}%`;
    document.getElementById('progress-days').textContent = daysLeft === 0 ? "Финиш! Каникулы 🎉" : `Осталось: ${daysLeft} дн.`;
}

document.getElementById('progress-widget').onclick = () => {
    appData.progressMode = appData.progressMode === 'semester' ? 'year' : 'semester';
    saveData();
    updateProgressWidget();
};

document.getElementById('open-debts-btn').onclick = () => {
    renderDebtsModal();
    document.getElementById('debts-modal').classList.add('active');
};

document.getElementById('close-debts-modal').onclick = () => document.getElementById('debts-modal').classList.remove('active');

function renderDebtsModal() {
    const listEl = document.getElementById('all-debts-list');
    listEl.innerHTML = '';
    let found = false;

    Object.entries(appData.lessons).forEach(([dateKey, dayList]) => {
        dayList.forEach(lesson => {
            if (lesson.hasDebt) {
                found = true;
                const item = document.createElement('div');
                item.className = 'debt-item';
                item.innerHTML = `
                    <div class="debt-item-info">
                        <strong>${lesson.title}</strong>
                        <span>Дата: ${dateKey} • ${lesson.homework ? 'ДЗ: ' + lesson.homework : 'Пропуск / Хвост'}</span>
                    </div>
                    <button class="close-debt-btn">✅ Закрыть</button>
                `;
                item.querySelector('button').onclick = () => {
                    lesson.hasDebt = false;
                    saveData();
                    renderDebtsModal();
                    render();
                };
                listEl.appendChild(item);
            }
        });
    });

    if (!found) {
        listEl.innerHTML = `<div style="text-align:center; color:var(--text-muted); padding:20px;">Долгов нет! Красавчик 🎉</div>`;
    }
}

function renderStatsTab() {
    const todayStr = getDateStr(0);
    const statsBySubject = {};
    let globalPassed = 0;
    let globalSkipped = 0;

    Object.entries(appData.lessons).forEach(([dateKey, dayList]) => {
        dayList.forEach(lesson => {
            if (dateKey <= todayStr || lesson.skipped) {
                const subjName = getCleanSubjectName(lesson.title);
                const typeCode = getLessonTypeInfo(lesson.title).code;

                if (!statsBySubject[subjName]) {
                    statsBySubject[subjName] = {
                        total: 0, skipped: 0,
                        lecTotal: 0, lecSkip: 0,
                        practTotal: 0, practSkip: 0,
                        labTotal: 0, labSkip: 0
                    };
                }

                const s = statsBySubject[subjName];
                s.total++;
                globalPassed++;

                if (typeCode === 'lec') s.lecTotal++;
                if (typeCode === 'pract') s.practTotal++;
                if (typeCode === 'lab') s.labTotal++;

                if (lesson.skipped) {
                    s.skipped++;
                    globalSkipped++;
                    if (typeCode === 'lec') s.lecSkip++;
                    if (typeCode === 'pract') s.practSkip++;
                    if (typeCode === 'lab') s.labSkip++;
                }
            }
        });
    });

    const totalPct = globalPassed > 0 ? Math.round((globalSkipped / globalPassed) * 100) : 0;
    document.getElementById('total-skipped-text').textContent = `${globalSkipped} из ${globalPassed}`;
    document.getElementById('total-skipped-percent').textContent = `${totalPct}%`;

    const listEl = document.getElementById('stats-list');
    listEl.innerHTML = '';

    const entries = Object.entries(statsBySubject);
    if (entries.length === 0) {
        listEl.innerHTML = `<div style="text-align:center; color:var(--text-muted); margin-top:30px;">Пока нет прошедших пар для статистики 📊</div>`;
        return;
    }

    entries.sort((a, b) => b[1].skipped - a[1].skipped).forEach(([subj, s]) => {
        const pct = s.total > 0 ? Math.round((s.skipped / s.total) * 100) : 0;
        const lecBarW = s.total > 0 ? (s.lecSkip / s.total) * 100 : 0;
        const practBarW = s.total > 0 ? (s.practSkip / s.total) * 100 : 0;
        const labBarW = s.total > 0 ? (s.labSkip / s.total) * 100 : 0;

        const card = document.createElement('div');
        card.className = 'stat-card';
        card.innerHTML = `
            <div class="stat-card-top">
                <span class="stat-subj-title">${subj}</span>
                <span class="stat-subj-percent">${pct}% (${s.skipped}/${s.total})</span>
            </div>
            <div class="multi-bar">
                <div class="bar-seg lec" style="width: ${lecBarW}%;"></div>
                <div class="bar-seg pract" style="width: ${practBarW}%;"></div>
                <div class="bar-seg lab" style="width: ${labBarW}%;"></div>
            </div>
            <div class="stat-breakdown">
                ${s.lecTotal > 0 ? `<span class="stat-pill lec">Лекции: ${s.lecSkip}/${s.lecTotal}</span>` : ''}
                ${s.practTotal > 0 ? `<span class="stat-pill pract">Практики: ${s.practSkip}/${s.practTotal}</span>` : ''}
                ${s.labTotal > 0 ? `<span class="stat-pill lab">Лабы: ${s.labSkip}/${s.labTotal}</span>` : ''}
            </div>
        `;
        listEl.appendChild(card);
    });
}
document.querySelectorAll('.nav-tab').forEach(btn => {
    btn.onclick = () => {
        document.querySelectorAll('.nav-tab').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
        btn.classList.add('active');
        const targetTab = btn.getAttribute('data-tab');
        document.getElementById(targetTab).classList.add('active');
        
        if (targetTab === 'tab-archive') renderArchiveFolders();
        if (targetTab === 'tab-stats') renderStatsTab();
    };
});

let db;
const dbReq = indexedDB.open('SijeyStudyFilesDB', 1);
dbReq.onupgradeneeded = (e) => {
    db = e.target.result;
    if (!db.objectStoreNames.contains('files')) {
        db.createObjectStore('files', { keyPath: 'id', autoIncrement: true });
    }
};
dbReq.onsuccess = (e) => { db = e.target.result; };

function renderArchiveFolders() {
    document.getElementById('archive-folders-view').style.display = 'block';
    document.getElementById('archive-files-view').style.display = 'none';
    const grid = document.getElementById('folders-grid');
    grid.innerHTML = '';

    const allSubjects = new Set(appData.subjects);
    Object.values(appData.lessons).forEach(day => day.forEach(l => allSubjects.add(getCleanSubjectName(l.title))));

    if (!db) return;
    const tx = db.transaction('files', 'readonly');
    tx.objectStore('files').getAll().onsuccess = (e) => {
        const allFiles = e.target.result;
        allSubjects.forEach(subj => {
            const count = allFiles.filter(f => f.subject === subj).length;
            const folder = document.createElement('div');
            folder.className = 'folder-card';
            folder.innerHTML = `
                <div class="folder-icon">📁</div>
                <div class="folder-name">${subj}</div>
                <div class="folder-count">${count} файлов</div>
            `;
            folder.onclick = () => openSubjectFolder(subj);
            grid.appendChild(folder);
        });
    };
}

document.getElementById('new-subject-btn').onclick = () => {
    const name = prompt('Введи название предмета:');
    if (name && name.trim()) {
        appData.subjects.push(name.trim());
        saveData();
        renderArchiveFolders();
    }
};

function openSubjectFolder(subjectName) {
    currentArchiveSubject = subjectName;
    document.getElementById('archive-folders-view').style.display = 'none';
    document.getElementById('archive-files-view').style.display = 'block';
    document.getElementById('current-subject-title').textContent = subjectName;
    renderSubjectFiles();
}

document.getElementById('back-to-folders').onclick = () => renderArchiveFolders();

document.getElementById('archive-file-input').onchange = (e) => {
    const file = e.target.files[0];
    if (!file || !db) return;
    const topicInput = document.getElementById('file-topic-input');
    const topic = topicInput.value.trim() || file.name;

    const tx = db.transaction('files', 'readwrite');
    tx.objectStore('files').add({
        subject: currentArchiveSubject,
        topic: topic,
        fileName: file.name,
        fileType: file.type,
        date: new Date().toLocaleDateString('ru-RU'),
        blob: file
    });
    tx.oncomplete = () => {
        topicInput.value = '';
        e.target.value = '';
        renderSubjectFiles();
    };
};

function renderSubjectFiles() {
    const listEl = document.getElementById('subject-files-list');
    listEl.innerHTML = '';
    const tx = db.transaction('files', 'readonly');
    tx.objectStore('files').getAll().onsuccess = (e) => {
        const files = e.target.result.filter(f => f.subject === currentArchiveSubject);
        if (files.length === 0) {
            listEl.innerHTML = `<div style="text-align:center; color:var(--text-muted); margin-top:30px;">В этой папке пока пусто 📄</div>`;
            return;
        }
        files.reverse().forEach(f => {
            const item = document.createElement('div');
            item.className = 'file-item';
            item.innerHTML = `
                <div class="file-info">
                    <div class="file-topic">${f.topic}</div>
                    <div class="file-name">📎 ${f.fileName} (${f.date})</div>
                </div>
                <div class="file-actions">
                    <button class="file-btn download-btn">⬇️</button>
                    <button class="file-btn del delete-btn">🗑️</button>
                </div>
            `;
            item.querySelector('.download-btn').onclick = () => {
                const url = URL.createObjectURL(f.blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = f.fileName;
                a.click();
                URL.revokeObjectURL(url);
            };
            item.querySelector('.delete-btn').onclick = () => {
                const delTx = db.transaction('files', 'readwrite');
                delTx.objectStore('files').delete(f.id);
                delTx.oncomplete = () => renderSubjectFiles();
            };
            listEl.appendChild(item);
        });
    };
}
document.getElementById('open-add-lesson-btn').onclick = () => {
    document.getElementById('add-lesson-date-label').textContent = `Дата: ${formatDisplayDate(currentDateOffset)}`;
    document.getElementById('add-lesson-modal').classList.add('active');
};

document.getElementById('close-add-lesson-modal').onclick = () => {
    document.getElementById('add-lesson-modal').classList.remove('active');
};

document.getElementById('confirm-add-lesson-btn').onclick = () => {
    const title = document.getElementById('new-lesson-title').value.trim();
    const start = document.getElementById('new-lesson-start').value || "08:00";
    const end = document.getElementById('new-lesson-end').value || "09:35";
    const room = document.getElementById('new-lesson-room').value.trim() || "ауд. не указ.";

    if (!title) return alert('Введи название предмета!');

    const dateKey = getDateStr(currentDateOffset);
    if (!appData.lessons[dateKey]) appData.lessons[dateKey] = new Array();

    appData.lessons[dateKey].push({
        id: Date.now(),
        time: start,
        endTime: end,
        title: title,
        room: room,
        skipped: false,
        hasDebt: false,
        homework: ""
    });

    document.getElementById('new-lesson-title').value = '';
    saveData();
    document.getElementById('add-lesson-modal').classList.remove('active');
    render();
};

document.getElementById('open-ical-btn').onclick = () => {
    document.getElementById('ical-url-input').value = appData.icalUrl || '';
    document.getElementById('ical-status').textContent = '';
    document.getElementById('ical-modal').classList.add('active');
};

document.getElementById('close-ical-modal').onclick = () => {
    document.getElementById('ical-modal').classList.remove('active');
};

function parseIcalDate(raw) {
    const clean = raw.split(':').pop().trim();
    const y = Number(clean.slice(0, 4));
    const m = Number(clean.slice(4, 6)) - 1;
    const d = Number(clean.slice(6, 8));
    if (clean.includes('T')) {
        const hh = Number(clean.slice(9, 11));
        const mm = Number(clean.slice(11, 13));
        return clean.endsWith('Z') ? new Date(Date.UTC(y, m, d, hh, mm)) : new Date(y, m, d, hh, mm);
    }
    return new Date(y, m, d, 8, 0);
}

document.getElementById('sync-ical-btn').onclick = async () => {
    const url = document.getElementById('ical-url-input').value.trim();
    const statusEl = document.getElementById('ical-status');
    if (!url) return statusEl.textContent = '⚠️ Вставь ссылку!';

    appData.icalUrl = url;
    saveData();
    statusEl.textContent = '⏳ Загружаю расписание...';

    const sources = [
        url,
        'https://codetabs.com' + encodeURIComponent(url),
        'https://corsproxy.io' + encodeURIComponent(url),
        'https://allorigins.win' + encodeURIComponent(url)
    ];

    let text = null;
    for (const src of sources) {
        try {
            const res = await fetch(src);
            if (res.ok) {
                const data = await res.text();
                if (data.includes('BEGIN:VCALENDAR')) {
                    text = data;
                    break;
                }
            }
        } catch (e) {}
    }

    if (!text) {
        statusEl.textContent = '❌ Не удалось загрузить. Если открыто с рабочего стола — залей папку на хостинг (Netlify Drop).';
        return;
    }

    const unfolded = text.replace(/\r?\n[ \t]/g, '');
    const events = unfolded.split('BEGIN:VEVENT');
    let importedCount = 0;

    appData.lessons = {};
    appData.subjects = new Array();
    const cleanSubjects = new Set();

    for (let i = 1; i < events.length; i++) {
        const block = events[i].split('END:VEVENT')[0];
        const lines = block.split(/\r?\n/);
        let summary = '', dtstart = '', dtend = '', location = '', teacher = '';

        lines.forEach(line => {
            if (line.startsWith('SUMMARY')) summary = line.split(':').slice(1).join(':').replace(/\\,/g, ',').trim();
            if (line.startsWith('DTSTART')) dtstart = line;
            if (line.startsWith('DTEND')) dtend = line;
            if (line.startsWith('LOCATION')) location = line.split(':').slice(1).join(':').replace(/\\,/g, ',').trim();
            if (line.startsWith('DESCRIPTION')) teacher = line.split(':').slice(1).join(':').replace(/\\,/g, ',').trim();
        });

        if (summary && dtstart) {
            const startObj = parseIcalDate(dtstart);
            const endObj = dtend ? parseIcalDate(dtend) : new Date(startObj.getTime() + 95 * 60000);

            const dateKey = `${startObj.getFullYear()}-${String(startObj.getMonth() + 1).padStart(2, '0')}-${String(startObj.getDate()).padStart(2, '0')}`;
            const timeStr = `${String(startObj.getHours()).padStart(2, '0')}:${String(startObj.getMinutes()).padStart(2, '0')}`;
            const endTimeStr = `${String(endObj.getHours()).padStart(2, '0')}:${String(endObj.getMinutes()).padStart(2, '0')}`;

            const shortRoom = location.replace(/^ПГНИУ,\s*/i, '');
            const metaInfo = teacher ? `${shortRoom} • ${teacher}` : shortRoom;

            cleanSubjects.add(getCleanSubjectName(summary));

            if (!appData.lessons[dateKey]) appData.lessons[dateKey] = new Array();
            appData.lessons[dateKey].push({
                id: Date.now() + i,
                time: timeStr,
                endTime: endTimeStr,
                title: summary,
                room: metaInfo || 'по расписанию',
                skipped: false,
                hasDebt: false,
                homework: ''
            });
            importedCount++;
        }
    }

    appData.subjects = Array.from(cleanSubjects);
    saveData();
    render();
    statusEl.textContent = `✅ Готово! Загружено пар: ${importedCount}`;
    setTimeout(() => document.getElementById('ical-modal').classList.remove('active'), 1200);
};

async function loadMySchedule() {
    if (window.location.search.includes('me=1')) {
        localStorage.setItem('sijey_owner', 'true');
    }

    // Если это НЕ твой телефон, очищаем личные пары ПГНИУ
    if (localStorage.getItem('sijey_owner') !== 'true') {
        const hasPsu = Object.values(appData.lessons).some(day => day.some(l => (l.room || '').includes('корпус') || (l.room || '').includes('Лыжная')));
        if (hasPsu) {
            appData.lessons = {};
            appData.subjects = [];
            saveData();
            render();
        }
        return;
    }



    try {
        const res = await fetch('schedule.ics?t=' + Date.now());
        if (!res.ok) return;
        let text = await res.text();
        if (!text.includes('BEGIN:VEVENT')) return;

        // Восстанавливаем переносы строк перед ключевыми тегами iCal
        const tags = ['BEGIN:', 'END:', 'DTSTART', 'DTEND', 'DTSTAMP', 'UID:', 'CREATED', 'DESCRIPTION:', 'LAST-MODIFIED', 'LOCATION:', 'SEQUENCE:', 'STATUS:', 'SUMMARY:', 'TRANSP:'];
        tags.forEach(tag => {
            text = text.split(tag).join('\n' + tag);
        });

        const events = text.split('BEGIN:VEVENT');
        const newLessons = {};
        const cleanSubjects = new Set();

        for (let i = 1; i < events.length; i++) {
            const block = events[i].split('END:VEVENT')[0];
            const lines = block.split('\n');
            let summary = '', dtstart = '', dtend = '', location = '', teacher = '';

            lines.forEach(line => {
                const l = line.trim();
                if (l.startsWith('SUMMARY:')) summary = l.slice(8).replace(/\\,/g, ',').trim();
                if (l.startsWith('DTSTART')) dtstart = l;
                if (l.startsWith('DTEND')) dtend = l;
                if (l.startsWith('LOCATION:')) location = l.slice(9).replace(/\\,/g, ',').trim();
                if (l.startsWith('DESCRIPTION:')) teacher = l.slice(12).replace(/\\,/g, ',').trim();
            });

            if (summary && dtstart) {
                const startObj = parseIcalDate(dtstart);
                const endObj = dtend ? parseIcalDate(dtend) : new Date(startObj.getTime() + 95 * 60000);
                const dateKey = `${startObj.getFullYear()}-${String(startObj.getMonth() + 1).padStart(2, '0')}-${String(startObj.getDate()).padStart(2, '0')}`;
                const timeStr = `${String(startObj.getHours()).padStart(2, '0')}:${String(startObj.getMinutes()).padStart(2, '0')}`;
                const endTimeStr = `${String(endObj.getHours()).padStart(2, '0')}:${String(endObj.getMinutes()).padStart(2, '0')}`;
                const shortRoom = location.replace(/^ПГНИУ,\s*/i, '');
                const metaInfo = teacher ? `${shortRoom} • ${teacher}` : shortRoom;

                cleanSubjects.add(getCleanSubjectName(summary));

                const oldDay = appData.lessons[dateKey] || [];
                const existing = oldDay.find(l => l.time === timeStr && l.title === summary);

                if (!newLessons[dateKey]) newLessons[dateKey] = [];
                newLessons[dateKey].push({
                    id: existing ? existing.id : Date.now() + i,
                    time: timeStr,
                    endTime: endTimeStr,
                    title: summary,
                    room: metaInfo || 'по расписанию',
                    skipped: existing ? existing.skipped : false,
                    hasDebt: existing ? existing.hasDebt : false,
                    homework: existing ? existing.homework : ''
                });
            }
        }

        if (Object.keys(newLessons).length > 0) {
            appData.lessons = newLessons;
            appData.subjects = Array.from(cleanSubjects);
            saveData();
            render();
        }
    } catch (e) {}
}

document.getElementById('ical-file-input').onchange = (e) => {
    const file = e.target.files[0];
    const statusEl = document.getElementById('ical-status');
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
        let text = ev.target.result;
        if (!text.includes('BEGIN:VEVENT')) {
            statusEl.textContent = '❌ В этом файле нет расписания.';
            return;
        }

        const tags = ['BEGIN:', 'END:', 'DTSTART', 'DTEND', 'DTSTAMP', 'UID:', 'CREATED', 'DESCRIPTION:', 'LAST-MODIFIED', 'LOCATION:', 'SEQUENCE:', 'STATUS:', 'SUMMARY:', 'TRANSP:'];
        tags.forEach(tag => {
            text = text.split(tag).join('\n' + tag);
        });

        const events = text.split('BEGIN:VEVENT');
        const newLessons = {};
        const cleanSubjects = new Set();
        let importedCount = 0;

        for (let i = 1; i < events.length; i++) {
            const block = events[i].split('END:VEVENT')[0];
            const lines = block.split('\n');
            let summary = '', dtstart = '', dtend = '', location = '', teacher = '';

            lines.forEach(line => {
                const l = line.trim();
                if (l.startsWith('SUMMARY:')) summary = l.slice(8).replace(/\\,/g, ',').trim();
                if (l.startsWith('DTSTART')) dtstart = l;
                if (l.startsWith('DTEND')) dtend = l;
                if (l.startsWith('LOCATION:')) location = l.slice(9).replace(/\\,/g, ',').trim();
                if (l.startsWith('DESCRIPTION:')) teacher = l.slice(12).replace(/\\,/g, ',').trim();
            });

            if (summary && dtstart) {
                const startObj = parseIcalDate(dtstart);
                const endObj = dtend ? parseIcalDate(dtend) : new Date(startObj.getTime() + 95 * 60000);
                const dateKey = `${startObj.getFullYear()}-${String(startObj.getMonth() + 1).padStart(2, '0')}-${String(startObj.getDate()).padStart(2, '0')}`;
                const timeStr = `${String(startObj.getHours()).padStart(2, '0')}:${String(startObj.getMinutes()).padStart(2, '0')}`;
                const endTimeStr = `${String(endObj.getHours()).padStart(2, '0')}:${String(endObj.getMinutes()).padStart(2, '0')}`;
                const shortRoom = location.replace(/^ПГНИУ,\s*/i, '');
                const metaInfo = teacher ? `${shortRoom} • ${teacher}` : shortRoom;

                cleanSubjects.add(getCleanSubjectName(summary));

                if (!newLessons[dateKey]) newLessons[dateKey] = [];
                newLessons[dateKey].push({
                    id: Date.now() + i,
                    time: timeStr,
                    endTime: endTimeStr,
                    title: summary,
                    room: metaInfo || 'по расписанию',
                    skipped: false,
                    hasDebt: false,
                    homework: ''
                });
                importedCount++;
            }
        }

        if (importedCount > 0) {
            appData.lessons = newLessons;
            appData.subjects = Array.from(cleanSubjects);
            saveData();
            render();
            statusEl.textContent = `✅ Готово! Загружено пар: ${importedCount}`;
            setTimeout(() => document.getElementById('ical-modal').classList.remove('active'), 1200);
        }
    };
    reader.readAsText(file);
};

render();
loadMySchedule();

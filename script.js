// ▼▼▼▼▼▼ [1단계에서 복사한 firebaseConfig 내용을 여기에 덮어쓰세요] ▼▼▼▼▼▼
const firebaseConfig = {
  apiKey: "AIzaSyCoW3y5AlcBFoN34jWm7nCZpOEpfbgnwUw",
  authDomain: "lesson-planner-237d2.firebaseapp.com",
  databaseURL: "https://lesson-planner-237d2-default-rtdb.firebaseio.com",
  projectId: "lesson-planner-237d2",
  storageBucket: "lesson-planner-237d2.firebasestorage.app",
  messagingSenderId: "183056842987",
  appId: "1:183056842987:web:df2ea5a8cd64d344f7feae",
  measurementId: "G-17H3WSX8T8"
};
// ▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲

// 앱 초기화
firebase.initializeApp(firebaseConfig);
const db = firebase.database();

const TARGET_DATE = new Date('2026-11-16'); 
const YEAR = 2026;
let currentMonth = 0; 
let selectedDate = null;
let isTeacherMode = false;
let appData = { notice: "", lessons: {}, tasks: {}, feedbacks: {} };

document.addEventListener('DOMContentLoaded', init);

function init() {
    setupRealtimeListener(); // 데이터 실시간 연동 시작
    renderCalendar();
    setupEventListeners();
}

// 1. 데이터 실시간 수신 (읽기)
function setupRealtimeListener() {
    db.ref('tutoring/data').on('value', (snapshot) => {
        const data = snapshot.val();
        if (data) {
            appData = data;
            // 안전장치: 구조가 비어있으면 초기화
            if(!appData.tasks) appData.tasks = {};
            if(!appData.lessons) appData.lessons = {};
            if(!appData.feedbacks) appData.feedbacks = {};
            
            // 화면 갱신
            renderNotice();
            renderCalendar();
            if (selectedDate && !document.getElementById('view-daily').classList.contains('hidden')) {
                renderAllTasks();
                document.getElementById('feedback-text').value = appData.feedbacks[selectedDate] || "";
            }
        } else {
            // 처음 실행 시 기본 데이터 생성
            saveData(); 
        }
    });
}

// 2. 데이터 저장 (쓰기)
function saveData() {
    db.ref('tutoring/data').set(appData).catch(err => console.error("저장 실패:", err));
}

// --- 캘린더 관련 ---
function renderCalendar() {
    const grid = document.getElementById('calendar-grid');
    const monthDisplay = document.getElementById('current-month-display');
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    
    monthDisplay.innerText = monthNames[currentMonth];
    grid.innerHTML = '';

    const firstDay = new Date(YEAR, currentMonth, 1);
    const lastDay = new Date(YEAR, currentMonth + 1, 0);
    let startDay = firstDay.getDay() - 1; 
    if (startDay < 0) startDay = 6;

    for (let i = 0; i < startDay; i++) grid.appendChild(document.createElement('div'));

    for (let d = 1; d <= lastDay.getDate(); d++) {
        const dateStr = `${YEAR}-${String(currentMonth+1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const cell = document.createElement('div');
        cell.className = 'day-cell';
        
        const num = document.createElement('div');
        num.className = 'day-num';
        num.innerText = d;
        
        if (appData.lessons && appData.lessons[dateStr]) {
            cell.classList.add('has-lesson');
            const time = document.createElement('div');
            time.className = 'lesson-time';
            time.innerText = appData.lessons[dateStr];
            cell.appendChild(time);
        }
        cell.appendChild(num);
        cell.onclick = () => handleDateClick(dateStr);
        grid.appendChild(cell);
    }
}

function handleDateClick(dateStr) {
    if (isTeacherMode) {
        const current = appData.lessons[dateStr];
        if (current) {
            if(confirm('수업 일정을 삭제하시겠습니까?')) {
                delete appData.lessons[dateStr];
                saveData();
            }
        } else {
            const time = prompt('수업 시간을 입력하세요 (예: 14:00)');
            if (time) {
                appData.lessons[dateStr] = time;
                saveData();
            }
        }
    } else {
        openDailyView(dateStr);
    }
}

// --- 체크리스트 상세 화면 ---
function openDailyView(dateStr) {
    selectedDate = dateStr;
    document.getElementById('view-calendar').classList.add('hidden');
    document.getElementById('view-daily').classList.remove('hidden');

    const dateObj = new Date(dateStr);
    const monthNames = ["Jan.", "Feb.", "Mar.", "Apr.", "May.", "Jun.", "Jul.", "Aug.", "Sep.", "Oct.", "Nov.", "Dec."];
    document.getElementById('daily-date-title').innerText = `${monthNames[dateObj.getMonth()]} ${String(dateObj.getDate()).padStart(2, '0')}`;

    const diff = Math.ceil((TARGET_DATE - dateObj) / (1000 * 60 * 60 * 24));
    document.getElementById('d-day-display').innerText = `D - ${diff}`;

    renderAllTasks();
    document.getElementById('feedback-text').value = appData.feedbacks[dateStr] || "";
}

function renderAllTasks() {
    renderTasks('korean');
    renderTasks('english');
    renderTasks('social');
}

function renderTasks(subject) {
    const list = document.getElementById(`list-${subject}`);
    list.innerHTML = '';
    
    if (!appData.tasks[selectedDate]) appData.tasks[selectedDate] = {};
    const tasks = appData.tasks[selectedDate][subject] || [];
    
    tasks.forEach((task, index) => {
        const li = document.createElement('li');
        li.className = 'task-item';
        
        // 체크박스
        const chk = document.createElement('input');
        chk.type = 'checkbox';
        chk.className = 'task-checkbox';
        chk.checked = task.done;
        chk.onchange = () => { task.done = chk.checked; saveData(); };

        // 텍스트 (클릭해서 수정 가능)
        const textSpan = document.createElement('span');
        textSpan.className = 'task-content';
        if (task.done) textSpan.classList.add('done');
        textSpan.innerText = task.text;
        textSpan.contentEditable = true;
        
        textSpan.onblur = () => { task.text = textSpan.innerText; saveData(); }; // 포커스 잃으면 저장
        textSpan.onkeydown = (e) => { if(e.key==='Enter') { e.preventDefault(); textSpan.blur(); } };

        // 삭제 버튼 (X)
        const delBtn = document.createElement('span');
        delBtn.className = 'delete-btn';
        delBtn.innerHTML = '&times;';
        delBtn.onclick = () => {
            if(confirm('삭제하시겠습니까?')) {
                tasks.splice(index, 1);
                saveData();
            }
        };

        li.appendChild(chk);
        li.appendChild(textSpan);
        li.appendChild(delBtn);
        list.appendChild(li);
    });
}

// --- 공지 및 기타 ---
function renderNotice() {
    const noticeDiv = document.getElementById('notice-text');
    noticeDiv.innerText = appData.notice || "공지사항이 없습니다.";
    
    if (isTeacherMode) {
        noticeDiv.contentEditable = true;
        noticeDiv.onblur = () => { appData.notice = noticeDiv.innerText; saveData(); };
    } else {
        noticeDiv.contentEditable = false;
    }
}

function setupEventListeners() {
    document.getElementById('bell-icon').onclick = (e) => {
        e.stopPropagation();
        isTeacherMode = !isTeacherMode;
        document.getElementById('mode-toggle').innerText = isTeacherMode ? "Teacher Mode: ON" : "Teacher Mode: OFF";
        document.getElementById('mode-toggle').classList.toggle('mode-active', isTeacherMode);
        renderNotice();
        alert(isTeacherMode ? "선생님 모드: 날짜 클릭 시 수업 등록, 공지 수정 가능" : "학생 모드: 체크리스트 작성 가능");
    };

    document.getElementById('feedback-text').onchange = (e) => {
        if(!selectedDate) return;
        if(!appData.feedbacks) appData.feedbacks = {};
        appData.feedbacks[selectedDate] = e.target.value;
        saveData();
    };

    document.getElementById('back-btn').onclick = () => {
        document.getElementById('view-daily').classList.add('hidden');
        document.getElementById('view-calendar').classList.remove('hidden');
        selectedDate = null;
    };

    document.getElementById('current-month-display').onclick = () => {
        const overlay = document.getElementById('month-picker-overlay');
        overlay.innerHTML = '';
        overlay.classList.remove('hidden');
        ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"].forEach((m, i) => {
            const d = document.createElement('div'); d.className='month-option'; d.innerText=m;
            d.onclick=()=>{ currentMonth=i; renderCalendar(); overlay.classList.add('hidden'); };
            overlay.appendChild(d);
        });
    };

    ['korean', 'english', 'social'].forEach(subj => {
        document.getElementById(`input-${subj}`).addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && e.target.value.trim() !== '') {
                if (!appData.tasks[selectedDate]) appData.tasks[selectedDate] = {};
                if (!appData.tasks[selectedDate][subj]) appData.tasks[selectedDate][subj] = [];
                appData.tasks[selectedDate][subj].push({ text: e.target.value, done: false });
                e.target.value = '';
                saveData();
            }
        });
    });
}
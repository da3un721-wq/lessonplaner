// --- Configuration ---
const TARGET_DATE = new Date('2026-11-16'); // 수능 날짜
const YEAR = 2026;

// --- State ---
let currentMonth = 0; // 0 = Jan
let selectedDate = null;
let isTeacherMode = false;

// 데이터 구조
let appData = {
    notice: "선생님이 작성/수정 가능하도록",
    lessons: {},
    tasks: {},
    feedbacks: {}
};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', init);

function init() {
    loadData();
    renderCalendar();
    renderNotice();
    setupEventListeners();
}

function loadData() {
    const stored = localStorage.getItem('tutoringPlanData');
    if (stored) {
        appData = JSON.parse(stored);
    }
}

function saveData() {
    localStorage.setItem('tutoringPlanData', JSON.stringify(appData));
}

// --- Calendar Logic ---
function renderCalendar() {
    const grid = document.getElementById('calendar-grid');
    const monthDisplay = document.getElementById('current-month-display');
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    
    monthDisplay.innerText = monthNames[currentMonth];
    grid.innerHTML = '';

    const firstDay = new Date(YEAR, currentMonth, 1);
    const lastDay = new Date(YEAR, currentMonth + 1, 0);
    
    // 월요일 시작(0) 보정
    let startDay = firstDay.getDay() - 1;
    if (startDay < 0) startDay = 6;

    // 빈 칸
    for (let i = 0; i < startDay; i++) {
        const emptyCell = document.createElement('div');
        grid.appendChild(emptyCell);
    }

    // 날짜 생성
    for (let d = 1; d <= lastDay.getDate(); d++) {
        const dateStr = `${YEAR}-${String(currentMonth+1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const cell = document.createElement('div');
        cell.className = 'day-cell';
        
        const num = document.createElement('div');
        num.className = 'day-num';
        num.innerText = d;
        
        if (appData.lessons[dateStr]) {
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
            }
        } else {
            const time = prompt('수업 시간을 입력하세요 (예: 14:00)');
            if (time) appData.lessons[dateStr] = time;
        }
        saveData();
        renderCalendar();
    } else {
        openDailyView(dateStr);
    }
}

// --- Daily View Logic ---
function openDailyView(dateStr) {
    selectedDate = dateStr;
    document.getElementById('view-calendar').classList.add('hidden');
    document.getElementById('view-daily').classList.remove('hidden');

    const dateObj = new Date(dateStr);
    const monthNames = ["Jan.", "Feb.", "Mar.", "Apr.", "May.", "Jun.", "Jul.", "Aug.", "Sep.", "Oct.", "Nov.", "Dec."];
    document.getElementById('daily-date-title').innerText = `${monthNames[dateObj.getMonth()]} ${String(dateObj.getDate()).padStart(2, '0')}`;

    const diffTime = TARGET_DATE - dateObj;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
    document.getElementById('d-day-display').innerText = `D - ${diffDays}`;

    renderTasks('korean');
    renderTasks('english');
    renderTasks('social');

    const feedback = appData.feedbacks[dateStr] || "";
    document.getElementById('feedback-text').value = feedback;
}

// 수정 및 삭제 기능이 강화된 렌더링 함수
function renderTasks(subject) {
    const list = document.getElementById(`list-${subject}`);
    list.innerHTML = '';
    
    const tasks = (appData.tasks[selectedDate] && appData.tasks[selectedDate][subject]) || [];
    
    tasks.forEach((task, index) => {
        const li = document.createElement('li');
        li.className = 'task-item';
        
        // 1. 체크박스
        const chk = document.createElement('input');
        chk.type = 'checkbox';
        chk.className = 'task-checkbox';
        chk.checked = task.done;
        chk.onchange = () => {
            task.done = chk.checked;
            saveData();
            // 완료 시 텍스트에 줄 긋기 스타일 갱신
            contentSpan.classList.toggle('done', task.done);
        };

        // 2. 수정 가능한 텍스트 (contentEditable)
        const contentSpan = document.createElement('span');
        contentSpan.className = 'task-content';
        if (task.done) contentSpan.classList.add('done');
        contentSpan.innerText = task.text;
        contentSpan.contentEditable = true; // 수정 가능하게 설정

        // 수정 완료 이벤트 (포커스 잃을 때 저장)
        contentSpan.onblur = () => {
            task.text = contentSpan.innerText;
            saveData();
        };

        // 엔터키 누르면 줄바꿈 대신 저장하고 포커스 해제
        contentSpan.onkeydown = (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                contentSpan.blur();
            }
        };

        // 3. 삭제 버튼 (X)
        const delBtn = document.createElement('span');
        delBtn.className = 'delete-btn';
        delBtn.innerHTML = '&times;'; // × 기호
        delBtn.title = "삭제";
        delBtn.onclick = () => {
            if(confirm('정말 삭제하시겠습니까?')) {
                tasks.splice(index, 1); // 배열에서 삭제
                saveData();
                renderTasks(subject); // 재렌더링
            }
        };

        li.appendChild(chk);
        li.appendChild(contentSpan);
        li.appendChild(delBtn);
        list.appendChild(li);
    });
}

// --- Notice & Interaction Logic ---
function renderNotice() {
    const noticeDiv = document.getElementById('notice-text');
    noticeDiv.innerText = appData.notice;
    
    if (isTeacherMode) {
        noticeDiv.contentEditable = true;
        noticeDiv.onblur = () => {
            appData.notice = noticeDiv.innerText;
            saveData();
        };
    } else {
        noticeDiv.contentEditable = false;
    }
}

function setupEventListeners() {
    // 선생님 모드 토글
    document.getElementById('bell-icon').onclick = (e) => {
        e.stopPropagation();
        isTeacherMode = !isTeacherMode;
        
        const indicator = document.getElementById('mode-toggle');
        indicator.innerText = isTeacherMode ? "Teacher Mode: ON" : "Teacher Mode: OFF";
        indicator.className = isTeacherMode ? "mode-toggle mode-active" : "mode-toggle";
        
        renderNotice();
        alert(isTeacherMode ? "선생님 모드: 수업 등록 및 공지 수정 가능" : "학생 모드: 체크리스트 작성 가능");
    };

    // 피드백 저장
    document.getElementById('feedback-text').oninput = (e) => {
        if(!selectedDate) return;
        if(!appData.feedbacks) appData.feedbacks = {};
        appData.feedbacks[selectedDate] = e.target.value;
        saveData();
    };

    // 뒤로가기
    document.getElementById('back-btn').onclick = () => {
        document.getElementById('view-daily').classList.add('hidden');
        document.getElementById('view-calendar').classList.remove('hidden');
        selectedDate = null;
    };

    // 월 선택
    document.getElementById('current-month-display').onclick = () => {
        const overlay = document.getElementById('month-picker-overlay');
        overlay.innerHTML = '';
        const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
        
        months.forEach((m, idx) => {
            const div = document.createElement('div');
            div.className = 'month-option';
            div.innerText = m;
            div.onclick = () => {
                currentMonth = idx;
                renderCalendar();
                overlay.classList.add('hidden');
            };
            overlay.appendChild(div);
        });
        overlay.classList.remove('hidden');
    };

    // 과제 입력 이벤트 연결
    ['korean', 'english', 'social'].forEach(subject => {
        document.getElementById(`input-${subject}`).addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && e.target.value.trim() !== '') {
                if (!appData.tasks[selectedDate]) appData.tasks[selectedDate] = {};
                if (!appData.tasks[selectedDate][subject]) appData.tasks[selectedDate][subject] = [];
                
                appData.tasks[selectedDate][subject].push({
                    text: e.target.value,
                    done: false
                });
                
                e.target.value = '';
                saveData();
                renderTasks(subject);
            }
        });
    });
}
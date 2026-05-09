// ===== State =====
const STORAGE_KEY = 'daily-todos';
let todos = [];
let currentFilter = 'all';

// ===== DOM Elements =====
const todoForm = document.getElementById('todo-form');
const todoInput = document.getElementById('todo-input');
const todoList = document.getElementById('todo-list');
const emptyState = document.getElementById('empty-state');
const footerActions = document.getElementById('footer-actions');
const clearCompletedBtn = document.getElementById('clear-completed-btn');
const progressFill = document.getElementById('progress-fill');
const progressPercent = document.getElementById('progress-percent');
const progressSummary = document.getElementById('progress-summary');
const currentDateEl = document.getElementById('current-date');
const currentDayEl = document.getElementById('current-day');
const currentTimeEl = document.getElementById('current-time');
const countAll = document.getElementById('count-all');
const countActive = document.getElementById('count-active');
const countCompleted = document.getElementById('count-completed');
const filterTabs = document.querySelectorAll('.filter-tab');

// ===== Date & Time =====
function updateDateTime() {
    const now = new Date();

    const dateOptions = { year: 'numeric', month: 'long', day: 'numeric' };
    currentDateEl.textContent = now.toLocaleDateString('ko-KR', dateOptions);

    const dayOptions = { weekday: 'long' };
    currentDayEl.textContent = now.toLocaleDateString('ko-KR', dayOptions);

    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    currentTimeEl.textContent = `${hours}:${minutes}:${seconds}`;
}

updateDateTime();
setInterval(updateDateTime, 1000);

// ===== Storage =====
function getTodayKey() {
    const now = new Date();
    return `${STORAGE_KEY}-${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
}

function saveTodos() {
    localStorage.setItem(getTodayKey(), JSON.stringify(todos));
}

function loadTodos() {
    const stored = localStorage.getItem(getTodayKey());
    if (stored) {
        try {
            todos = JSON.parse(stored);
        } catch {
            todos = [];
        }
    } else {
        todos = [];
    }
}

// ===== Todo CRUD =====
function addTodo(text) {
    const now = new Date();
    const todo = {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        text: text.trim(),
        completed: false,
        createdAt: now.toISOString(),
        completedAt: null,
    };
    todos.unshift(todo);
    saveTodos();
    renderTodos();
}

function toggleTodo(id) {
    const todo = todos.find(t => t.id === id);
    if (todo) {
        todo.completed = !todo.completed;
        todo.completedAt = todo.completed ? new Date().toISOString() : null;
        saveTodos();
        renderTodos();
    }
}

function deleteTodo(id) {
    const item = document.querySelector(`[data-id="${id}"]`);
    if (item) {
        item.classList.add('removing');
        setTimeout(() => {
            todos = todos.filter(t => t.id !== id);
            saveTodos();
            renderTodos();
        }, 350);
    }
}

function clearCompleted() {
    const completedItems = document.querySelectorAll('.todo-item.completed');
    completedItems.forEach((item, index) => {
        setTimeout(() => {
            item.classList.add('removing');
        }, index * 60);
    });

    setTimeout(() => {
        todos = todos.filter(t => !t.completed);
        saveTodos();
        renderTodos();
    }, completedItems.length * 60 + 350);
}

// ===== Render =====
function getFilteredTodos() {
    switch (currentFilter) {
        case 'active':
            return todos.filter(t => !t.completed);
        case 'completed':
            return todos.filter(t => t.completed);
        default:
            return todos;
    }
}

function formatTime(isoString) {
    const date = new Date(isoString);
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
}

function renderTodos() {
    const filtered = getFilteredTodos();
    todoList.innerHTML = '';

    filtered.forEach(todo => {
        const li = document.createElement('li');
        li.className = `todo-item${todo.completed ? ' completed' : ''}`;
        li.dataset.id = todo.id;

        const timeLabel = todo.completed && todo.completedAt
            ? `${formatTime(todo.createdAt)} 생성 · ${formatTime(todo.completedAt)} 완료`
            : `${formatTime(todo.createdAt)} 생성`;

        li.innerHTML = `
            <input type="checkbox" class="todo-checkbox" 
                   id="check-${todo.id}" 
                   ${todo.completed ? 'checked' : ''}>
            <div class="todo-content">
                <label class="todo-text" for="check-${todo.id}">${escapeHtml(todo.text)}</label>
                <div class="todo-time">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="12" height="12">
                        <circle cx="12" cy="12" r="10"/>
                        <polyline points="12 6 12 12 16 14"/>
                    </svg>
                    ${timeLabel}
                </div>
            </div>
            <div class="todo-actions">
                <button class="action-btn complete-btn" title="${todo.completed ? '되돌리기' : '완료'}">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18">
                        ${todo.completed
                            ? '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>'
                            : '<polyline points="20 6 9 17 4 12"/>'}
                    </svg>
                </button>
                <button class="action-btn delete-btn" title="삭제">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18">
                        <line x1="18" y1="6" x2="6" y2="18"/>
                        <line x1="6" y1="6" x2="18" y2="18"/>
                    </svg>
                </button>
            </div>
        `;

        // Event listeners
        const checkbox = li.querySelector('.todo-checkbox');
        checkbox.addEventListener('change', () => toggleTodo(todo.id));

        const completeBtn = li.querySelector('.complete-btn');
        completeBtn.addEventListener('click', () => toggleTodo(todo.id));

        const deleteBtn = li.querySelector('.delete-btn');
        deleteBtn.addEventListener('click', () => deleteTodo(todo.id));

        todoList.appendChild(li);
    });

    updateCounts();
    updateProgress();
    updateEmptyState(filtered.length);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function updateCounts() {
    const total = todos.length;
    const completed = todos.filter(t => t.completed).length;
    const active = total - completed;

    countAll.textContent = total;
    countActive.textContent = active;
    countCompleted.textContent = completed;

    // Show/hide clear button
    if (completed > 0) {
        footerActions.classList.remove('hidden');
    } else {
        footerActions.classList.add('hidden');
    }
}

function updateProgress() {
    const total = todos.length;
    const completed = todos.filter(t => t.completed).length;

    if (total === 0) {
        progressFill.style.width = '0%';
        progressPercent.textContent = '0%';
        progressSummary.textContent = '할일을 추가해보세요!';
        return;
    }

    const percent = Math.round((completed / total) * 100);
    progressFill.style.width = `${percent}%`;
    progressPercent.textContent = `${percent}%`;

    if (percent === 100) {
        progressSummary.textContent = '🎉 모든 할일을 완료했어요! 수고했습니다!';
        document.querySelector('.progress-section').style.animation = 'celebrate 0.5s ease';
        setTimeout(() => {
            document.querySelector('.progress-section').style.animation = '';
        }, 500);
    } else if (percent >= 75) {
        progressSummary.textContent = `거의 다 했어요! ${total - completed}개 남았습니다`;
    } else if (percent >= 50) {
        progressSummary.textContent = `절반 이상 완료! ${total - completed}개 남았습니다`;
    } else if (completed > 0) {
        progressSummary.textContent = `${completed}개 완료, ${total - completed}개 남았습니다`;
    } else {
        progressSummary.textContent = `총 ${total}개의 할일이 있어요`;
    }
}

function updateEmptyState(filteredCount) {
    if (filteredCount === 0) {
        emptyState.classList.remove('hidden');
        if (currentFilter === 'completed') {
            emptyState.querySelector('.empty-text').textContent = '완료된 할일이 없어요';
            emptyState.querySelector('.empty-subtext').textContent = '할일을 체크해서 완료해보세요';
        } else if (currentFilter === 'active') {
            emptyState.querySelector('.empty-text').textContent = '모든 할일을 완료했어요!';
            emptyState.querySelector('.empty-subtext').textContent = '🎉 잘했어요!';
        } else {
            emptyState.querySelector('.empty-text').textContent = '아직 할일이 없어요';
            emptyState.querySelector('.empty-subtext').textContent = '위에서 새로운 할일을 추가해보세요';
        }
    } else {
        emptyState.classList.add('hidden');
    }
}

// ===== Events =====
todoForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = todoInput.value.trim();
    if (text) {
        addTodo(text);
        todoInput.value = '';
        todoInput.focus();
    }
});

clearCompletedBtn.addEventListener('click', clearCompleted);

filterTabs.forEach(tab => {
    tab.addEventListener('click', () => {
        filterTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        currentFilter = tab.dataset.filter;
        renderTodos();
    });
});

// ===== Init =====
loadTodos();
renderTodos();

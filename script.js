// script.js
// Основная логика для приложения «Заметки и трекер привычек»

/*
 * Получение темы от Telegram и установка CSS‑переменных.
 * В Telegram mini apps имеются параметры темы (themeParams), предоставляемые
 * через объект Telegram.WebApp. Эти параметры содержат цвета, которые
 * соответствуют текущей теме пользователя в Telegram (например, светлая
 * или тёмная). Согласно документации, мини‑приложения должны использовать
 * эти цвета, чтобы выглядеть нативно внутри клиента【986025457388191†L85-L91】.
 */
function applyTelegramTheme() {
  if (window.Telegram && window.Telegram.WebApp) {
    const theme = window.Telegram.WebApp.themeParams || {};
    const vars = {
      '--bg-color': theme.bg_color,
      '--secondary-bg-color': theme.secondary_bg_color,
      '--card-bg-color': theme.section_bg_color,
      '--accent-color': theme.link_color || theme.accent_color,
      '--text-color': theme.text_color,
      '--subtitle-color': theme.hint_color,
      '--border-color': theme.separator_color || '#2f3b4b',
      '--button-bg-color': theme.button_color,
      '--button-text-color': theme.button_text_color
    };
    for (const key in vars) {
      if (vars[key]) {
        document.documentElement.style.setProperty(key, vars[key]);
      }
    }
    // Настройка цвета заголовка и фона через методы API.
    // Согласно документации, можно менять цвет заголовка и фона
    // через методы web_app_set_header_color и web_app_set_background_color【986025457388191†L135-L144】.
    try {
      // Устанавливаем цвета только если методы доступны
      if (Telegram.WebApp.setHeaderColor && vars['--bg-color']) {
        Telegram.WebApp.setHeaderColor(vars['--bg-color']);
      }
      if (Telegram.WebApp.setBackgroundColor && vars['--bg-color']) {
        Telegram.WebApp.setBackgroundColor(vars['--bg-color']);
      }
    } catch (e) {
      console.warn('Ошибка при установке цветов заголовка/фона', e);
    }
  }
}

// Данные приложения
let notes = [];
let habits = [];

// Загрузка данных из локального хранилища
function loadData() {
  try {
    const notesData = localStorage.getItem('notesData');
    if (notesData) notes = JSON.parse(notesData);
  } catch (e) {
    console.error('Не удалось загрузить заметки', e);
  }
  try {
    const habitsData = localStorage.getItem('habitsData');
    if (habitsData) habits = JSON.parse(habitsData);
  } catch (e) {
    console.error('Не удалось загрузить привычки', e);
  }
}

// Сохранение данных
function saveData() {
  localStorage.setItem('notesData', JSON.stringify(notes));
  localStorage.setItem('habitsData', JSON.stringify(habits));
}

// Получить последние n дней, включая сегодня
function getLastNDates(n) {
  const dates = [];
  const today = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(today.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const dayOfWeek = d.getDay();
    // В JavaScript воскресенье — 0, нам нужно преобразовать
    const daysRu = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
    const label = daysRu[dayOfWeek];
    dates.push({ date: iso, label });
  }
  return dates;
}

// Функции для заметок
function addNote(content) {
  const note = {
    id: Date.now(),
    content: content.trim()
  };
  notes.unshift(note);
  saveData();
  updateNotesUI();
}

function deleteNote(id) {
  notes = notes.filter((n) => n.id !== id);
  saveData();
  updateNotesUI();
}

function updateNotesUI() {
  const listEl = document.getElementById('notes-list');
  listEl.innerHTML = '';
  if (notes.length === 0) {
    const empty = document.createElement('li');
    empty.textContent = 'Нет заметок';
    empty.style.color = getComputedStyle(document.documentElement).getPropertyValue(
      '--subtitle-color'
    );
    listEl.appendChild(empty);
    return;
  }
  notes.forEach((note) => {
    const item = document.createElement('li');
    item.className = 'note-item';
    const text = document.createElement('div');
    text.className = 'note-text';
    text.textContent = note.content;
    const delBtn = document.createElement('button');
    delBtn.className = 'delete-btn';
    delBtn.innerHTML = '&times;';
    delBtn.addEventListener('click', () => deleteNote(note.id));
    item.appendChild(text);
    item.appendChild(delBtn);
    listEl.appendChild(item);
  });
}

// Функции для привычек
function addHabit(name) {
  const habit = {
    id: Date.now(),
    name: name.trim(),
    completions: {}
  };
  habits.unshift(habit);
  saveData();
  updateHabitsUI();
}

function deleteHabit(id) {
  habits = habits.filter((h) => h.id !== id);
  saveData();
  updateHabitsUI();
}

function toggleHabitDay(habitId, date) {
  const habit = habits.find((h) => h.id === habitId);
  if (habit) {
    habit.completions[date] = !habit.completions[date];
    saveData();
    updateHabitsUI();
  }
}

function updateHabitsUI() {
  const container = document.getElementById('habits-list');
  container.innerHTML = '';
  if (habits.length === 0) {
    const empty = document.createElement('div');
    empty.textContent = 'Нет привычек';
    empty.style.color = getComputedStyle(document.documentElement).getPropertyValue(
      '--subtitle-color'
    );
    container.appendChild(empty);
    return;
  }
  const dates = getLastNDates(7);
  habits.forEach((habit) => {
    const card = document.createElement('div');
    card.className = 'habit-card';
    const header = document.createElement('div');
    header.className = 'habit-header';
    const nameEl = document.createElement('span');
    nameEl.className = 'habit-name';
    nameEl.textContent = habit.name;
    // Используем span вместо button, чтобы избежать
    // возможных конфликтов и перенаправлений кликов. Присваиваем
    // атрибут data-id для делегирования события при необходимости.
    const delBtn = document.createElement('span');
    delBtn.className = 'habit-delete-btn';
    delBtn.textContent = '×';
    delBtn.setAttribute('data-id', habit.id);
    delBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const id = Number(delBtn.getAttribute('data-id'));
      deleteHabit(id);
    });
    header.appendChild(nameEl);
    header.appendChild(delBtn);
    const daysContainer = document.createElement('div');
    daysContainer.className = 'habit-days';
    dates.forEach(({ date, label }) => {
      const dayCell = document.createElement('div');
      dayCell.className = 'day-cell';
      if (habit.completions[date]) {
        dayCell.classList.add('completed');
      }
      dayCell.textContent = label;
      dayCell.title = date;
      dayCell.addEventListener('click', () => toggleHabitDay(habit.id, date));
      daysContainer.appendChild(dayCell);
    });
    card.appendChild(header);
    card.appendChild(daysContainer);
    container.appendChild(card);
  });
}

// Переключение между секциями
function switchSection(section) {
  const notesTab = document.getElementById('tab-notes');
  const habitsTab = document.getElementById('tab-habits');
  const notesSection = document.getElementById('section-notes');
  const habitsSection = document.getElementById('section-habits');
  if (section === 'notes') {
    notesTab.classList.add('active');
    habitsTab.classList.remove('active');
    notesSection.classList.remove('hidden');
    habitsSection.classList.add('hidden');
  } else {
    notesTab.classList.remove('active');
    habitsTab.classList.add('active');
    notesSection.classList.add('hidden');
    habitsSection.classList.remove('hidden');
  }
}

// Инициализация
function init() {
  applyTelegramTheme();
  loadData();
  updateNotesUI();
  updateHabitsUI();
  // Обработка переключения вкладок
  document.getElementById('tab-notes').addEventListener('click', () => {
    switchSection('notes');
  });
  document.getElementById('tab-habits').addEventListener('click', () => {
    switchSection('habits');
  });
  // Обработка формы для заметок
  document.getElementById('note-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('note-input');
    const value = input.value.trim();
    if (value) {
      addNote(value);
      input.value = '';
    }
  });
  // Обработка формы для привычек
  document.getElementById('habit-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('habit-input');
    const value = input.value.trim();
    if (value) {
      addHabit(value);
      input.value = '';
    }
  });
  // Подписка на смену темы (например, пользователь переключился
  // между светлой и тёмной темой в Telegram)【986025457388191†L129-L131】
  if (window.Telegram && window.Telegram.WebApp) {
    Telegram.WebApp.onEvent('themeChanged', applyTelegramTheme);
  }
}

// Запуск после загрузки DOM
document.addEventListener('DOMContentLoaded', init);
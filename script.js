/**
 * ЛАБОРАТОРНА РОБОТА №4
 * Варіант: 5 (Робота з об'єктами: властивості, методи, this)
 */

// === 1. КЛАСИ ДЛЯ СТРУКТУРИ ТЕСТУ === 

// Базовий клас питання
class Question {
    constructor(text, points) {
        this.text = text;
        this.points = points;
    }
    render() { throw new Error("Метод render() має бути реалізований"); }
    checkAnswer() { throw new Error("Метод checkAnswer() має бути реалізований"); }
}

// Клас для Radio (одна відповідь) та Checkbox (кілька)
class ChoiceQuestion extends Question {
    constructor(text, options, correctIndices, type = 'radio', points = 1) {
        super(text, points);
        this.options = options;
        this.correctIndices = Array.isArray(correctIndices) ? correctIndices : [correctIndices];
        this.type = type; // 'radio' або 'checkbox'
        // Перемішуємо варіанти відповідей 
        this.shuffledOptions = this.options.map((opt, i) => ({ txt: opt, originalIndex: i }))
                                           .sort(() => Math.random() - 0.5);
    }

    render(index) {
        let html = `<div class="question-text">${index + 1}. ${this.text}</div><div class="options-list">`;
        this.shuffledOptions.forEach((opt, i) => {
            const inputType = this.type;
            html += `
                <label>
                    <input type="${inputType}" name="q${index}" value="${opt.originalIndex}">
                    ${opt.txt}
                </label>`;
        });
        html += `</div>`;
        return html;
    }

    checkAnswer(container) {
        const inputs = container.querySelectorAll(`input:checked`);
        const selected = Array.from(inputs).map(input => parseInt(input.value));
        
        // Для checkbox: повинні бути вибрані всі правильні і жодного неправильного
        if (this.type === 'checkbox') {
            const isCorrect = selected.length === this.correctIndices.length && 
                              selected.every(val => this.correctIndices.includes(val));
            return isCorrect ? this.points : 0;
        } else {
            // Для radio
            return (selected.length > 0 && this.correctIndices.includes(selected[0])) ? this.points : 0;
        }
    }
}

// Клас для введення коду або тексту (Input / Textarea) 
class CodeQuestion extends Question {
    constructor(text, correctCode, points = 2) {
        super(text, points);
        this.correctCode = correctCode.replace(/\s+/g, '').toLowerCase(); // Нормалізація для порівняння
    }

    render(index) {
        return `
            <div class="question-text">${index + 1}. ${this.text}</div>
            <textarea class="code-area" id="q${index}_text" rows="3" placeholder="Напишіть код тут..."></textarea>
        `;
    }

    checkAnswer(container) {
        const userCode = container.querySelector('textarea').value;
        const normalizedUserCode = userCode.replace(/\s+/g, '').toLowerCase();
        return normalizedUserCode.includes(this.correctCode) ? this.points : 0;
    }
}

// Клас для Select (випадаючий список) 
class SelectQuestion extends Question {
    constructor(text, options, correctIndex, points = 1) {
        super(text, points);
        this.options = options;
        this.correctIndex = correctIndex;
    }

    render(index) {
        let html = `<div class="question-text">${index + 1}. ${this.text}</div>`;
        html += `<select id="q${index}_select"><option value="" disabled selected>Оберіть відповідь</option>`;
        this.options.forEach((opt, i) => {
            html += `<option value="${i}">${opt}</option>`;
        });
        html += `</select>`;
        return html;
    }

    checkAnswer(container) {
        const select = container.querySelector('select');
        return parseInt(select.value) === this.correctIndex ? this.points : 0;
    }
}

// Клас для Drag & Drop 
class DragDropQuestion extends Question {
    constructor(text, pairs, points = 3) {
        super(text, points);
        this.pairs = pairs; // [{term: '...', def: '...'}, ...]
    }

    render(index) {
        // Перемішуємо терміни
        const terms = this.pairs.map((p, i) => ({ id: i, text: p.term })).sort(() => Math.random() - 0.5);
        
        let html = `<div class="question-text">${index + 1}. ${this.text}</div>`;
        
        // Зона елементів для перетягування
        html += `<div class="draggable-container">`;
        terms.forEach(t => {
            html += `<div class="draggable" draggable="true" data-id="${t.id}" id="drag_${index}_${t.id}">${t.text}</div>`;
        });
        html += `</div>`;

        // Зона цілей (Drop zones)
        html += `<div class="drop-zones">`;
        this.pairs.forEach((p, i) => {
            html += `
                <div class="drop-zone" data-target-id="${i}">
                    <span>${p.def}</span>
                    <span class="drop-placeholder">[Перетягніть сюди]</span>
                </div>`;
        });
        html += `</div>`;

        // Після рендерингу треба навісити події, це робимо в основному класі Quiz або тут через setTimeout
        setTimeout(() => this.addEvents(index), 0);
        return html;
    }

    addEvents(index) {
        const draggables = document.querySelectorAll(`.draggable`);
        const zones = document.querySelectorAll(`.drop-zone`);

        draggables.forEach(drag => {
            drag.addEventListener('dragstart', (e) => {
                e.dataTransfer.setData('text/plain', e.target.dataset.id);
                e.dataTransfer.setData('sourceId', e.target.id);
            });
        });

        zones.forEach(zone => {
            zone.addEventListener('dragover', (e) => {
                e.preventDefault(); // Дозволити drop 
                zone.classList.add('drag-over');
            });
            zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
            
            zone.addEventListener('drop', (e) => {
                e.preventDefault();
                zone.classList.remove('drag-over');
                const id = e.dataTransfer.getData('text/plain');
                const sourceId = e.dataTransfer.getData('sourceId');
                
                // Переміщуємо елемент у зону
                const draggedElement = document.getElementById(sourceId);
                const placeholder = zone.querySelector('.drop-placeholder');
                
                // Якщо там вже щось є, повертаємо старе назад (спрощено: просто замінюємо)
                if (placeholder) placeholder.remove();
                
                // Перевірка, щоб не додавати дублікати
                if(!zone.querySelector(`.draggable[data-id="${id}"]`)) {
                    // Видаляємо з інших зон, якщо він там був
                    const existing = document.querySelector(`.drop-zone .draggable[data-id="${id}"]`);
                    if(existing) existing.remove();
                    
                    zone.appendChild(draggedElement);
                }
            });
        });
    }

    checkAnswer(container) {
        let correctCount = 0;
        const zones = container.querySelectorAll('.drop-zone');
        zones.forEach(zone => {
            const targetId = zone.dataset.targetId;
            const droppedElem = zone.querySelector('.draggable');
            if (droppedElem && droppedElem.dataset.id === targetId) {
                correctCount++;
            }
        });
        // Пропорційна оцінка
        return (correctCount === this.pairs.length) ? this.points : 0;
    }
}

// === 2. БАНК ПИТАНЬ (ВАРІАНТ 5: ОБ'ЄКТИ) === 

const questionsBank = {
    easy: [
        new ChoiceQuestion("Як створити порожній об'єкт?", ["let obj = {}", "let obj = []", "let obj = ()", "let obj = new Array()"], 0, 'radio'),
        new ChoiceQuestion("Як отримати властивість 'age' об'єкта user?", ["user-age", "user.age", "user->age", "user::age"], 1, 'radio'),
        new SelectQuestion("Який оператор видаляє властивість з об'єкта?", ["remove", "delete", "clear", "discard"], 1),
        new ChoiceQuestion("Що повертає `typeof {}`?", ["array", "object", "null", "undefined"], 1, 'radio'),
        new CodeQuestion("Напишіть код для створення об'єкта `car` з властивістю `speed`, що дорівнює 100.", "const car = { speed: 100 }"),
        new ChoiceQuestion("Чи можна використовувати зарезервовані слова як ключі об'єкта?", ["Так", "Ні"], 0, 'radio'),
        new ChoiceQuestion("Який метод перетворює об'єкт в JSON рядок?", ["JSON.parse()", "JSON.toString()", "JSON.stringify()", "Object.toJSON()"], 2, 'radio'),
        new SelectQuestion("Що таке `this` в глобальному контексті (в браузері)?", ["null", "window", "document", "undefined"], 1),
        new ChoiceQuestion("Як перевірити, чи існує ключ 'id' в об'єкті `user`?", ["'id' in user", "user.has('id')", "user.exist('id')", "user.contains('id')"], 0, 'radio'),
        new CodeQuestion("Заповніть пропуск: `const obj = { name: 'Ann' }; console.log(obj['____']);` щоб вивело Ann.", "name"),
        new DragDropQuestion("Співставте терміни", [{term: "Властивість", def: "Змінна в об'єкті"}, {term: "Метод", def: "Функція в об'єкті"}], 3),
        new ChoiceQuestion("Який цикл використовується для перебору ключів об'єкта?", ["for...of", "for...in", "forEach", "map"], 1, 'radio'),
        new CodeQuestion("Додайте властивість `isAdmin` зі значенням `true` до об'єкта `user`.", "user.isAdmin = true"),
        new ChoiceQuestion("Що виведе `console.log({} == {})`?", ["true", "false", "undefined", "error"], 1, 'radio'), // Об'єкти порівнюються за посиланням
        new ChoiceQuestion("Що робить `Object.assign({}, obj)`?", ["Створює посилання", "Створює поверхневу копію", "Видаляє об'єкт", "Заморожує об'єкт"], 1, 'radio')
    ],
    medium: [
        new ChoiceQuestion("Які методи повертають масив ключів та значень?", ["Object.keys()", "Object.values()", "Object.entries()", "Всі перелічені"], 3, 'radio'),
        new CodeQuestion("Виправте помилку в коді: `const user = { name: 'Alex', sayHi() { return 'Hi ' + this.name } };` (код вірний, введіть 'ok')", "ok"),
        new ChoiceQuestion("В чому різниця між `this` у стрілковій та звичайній функції?", ["Немає різниці", "Стрілкова не має власного this", "Звичайна не має this", "Стрілкова завжди посилається на window"], 1, 'radio'),
        new DragDropQuestion("Співставте методи Object", [
            {term: "Object.keys()", def: "Повертає масив ключів"},
            {term: "Object.values()", def: "Повертає масив значень"},
            {term: "Object.freeze()", def: "Забороняє зміну об'єкта"}
        ], 3),
        new CodeQuestion("Використайте деструктуризацію, щоб витягнути `name` з `const u = {name: 'A', age: 2}`.", "const { name } = u"),
        new SelectQuestion("Що поверне `Object.is(NaN, NaN)`?", ["true", "false", "undefined", "NaN"], 0),
        new ChoiceQuestion("Що таке 'Optional Chaining'?", ["obj?.prop", "obj??prop", "obj!!prop", "obj..prop"], 0, 'radio'),
        new ChoiceQuestion("Який атрибут дескриптора властивості робить її невидимою для циклу `for..in`?", ["writable", "enumerable", "configurable", "value"], 1, 'radio'),
        new CodeQuestion("Створіть метод `getArea` для об'єкта `rect = {w: 10, h: 5}` який повертає площу.", "getArea() { return this.w * this.h; }"),
        new ChoiceQuestion("Що буде результатом `this` у виклику `method.call(context)`?", ["window", "context", "undefined", "method"], 1, 'radio'),
        new ChoiceQuestion("Які типи даних можуть бути ключами об'єкта?", ["Тільки рядки", "Рядки та Symbol", "Будь-які", "Тільки числа"], 1, 'radio'),
        new CodeQuestion("Debugging: `let user = { name: 'John' }; let admin = user; admin.name = 'Pete';` Чому дорівнює `user.name`?", "Pete"),
        new ChoiceQuestion("Як створити об'єкт без прототипу?", ["Object.create(null)", "{}", "new Object()", "Object.create({})"], 0, 'radio'),
        new ChoiceQuestion("Для чого використовується ключове слово `super`?", ["Виклик батьківського конструктора/методу", "Створення супер-об'єкта", "Видалення класу", "Нічого з переліченого"], 0, 'radio'),
        new ChoiceQuestion("Як клонувати об'єкт глибоко (deep clone)?", ["Object.assign", "Spread operator", "JSON.stringify/parse", "Object.clone()"], 2, 'radio')
    ],
    hard: [
        new CodeQuestion("Реалізуйте геттер `fullName` для `{firstName: 'I', lastName: 'F'}`, який повертає повне ім'я.", "get fullName() { return this.firstName + ' ' + this.lastName; }"),
        new DragDropQuestion("Співставте дескриптори властивостей", [
            {term: "writable", def: "Можна змінювати значення"},
            {term: "configurable", def: "Можна видаляти властивість"},
            {term: "enumerable", def: "Видно в циклах"}
        ], 4),
        new ChoiceQuestion("Що виведе `console.log(this)` в методі, який передали як callback у `setTimeout` (без bind)?", ["Об'єкт", "window / undefined", "Функцію", "null"], 1, 'radio'),
        new ChoiceQuestion("Як працює `bind`?", ["Викликає функцію відразу", "Повертає нову функцію з прив'язаним контекстом", "Змінює контекст глобально", "Видаляє контекст"], 1, 'radio'),
        new SelectQuestion("Що таке `__proto__`?", ["Властивість-аксесор до [[Prototype]]", "Сам об'єкт прототипу", "Копія об'єкта", "Функція конструктор"], 0),
        new CodeQuestion("Напишіть клас `Animal` з конструктором, що приймає `name`.", "class Animal { constructor(name) { this.name = name; } }"),
        new ChoiceQuestion("Чи наслідуються статичні методи класу?", ["Так", "Ні", "Тільки в strict mode", "Тільки якщо public"], 0, 'radio'),
        new CodeQuestion("Як заборонити додавання нових властивостей, але дозволити змінювати старі?", "Object.seal(obj)"),
        new ChoiceQuestion("Що робить `Reflect.ownKeys(obj)`?", ["Повертає enumerable ключі", "Повертає всі ключі (string + symbol)", "Тільки Symbol ключі", "Повертає прототип"], 1, 'radio'),
        new ChoiceQuestion("Що таке Proxy в JS?", ["Сервер", "Обгортка для перехоплення операцій з об'єктом", "Копія об'єкта", "База даних"], 1, 'radio'),
        new CodeQuestion("Створіть Computed Property Name 'x' + 1 (де x=1) зі значенням 5.", "{ [x + 1]: 5 }"),
        new ChoiceQuestion("Яка різниця між Map та Object?", ["Map зберігає порядок, ключі будь-якого типу", "Map не має методів", "Object швидший", "Немає різниці"], 0, 'radio'),
        new ChoiceQuestion("Чи можна змінити `this` для стрілкової функції за допомогою `call`?", ["Так", "Ні", "Іноді", "Тільки в класах"], 1, 'radio'),
        new ChoiceQuestion("Що таке 'Втрата контексту' (losing this)?", ["Коли this = null", "Коли метод передається окремо від об'єкта", "Коли об'єкт видалено", "Помилка синтаксису"], 1, 'radio'),
        new CodeQuestion("Як перевірити, чи є об'єкт екземпляром класу `User`?", "obj instanceof User")
    ]
};

// === 3. ОСНОВНА ЛОГІКА ДОДАТКУ ===

class QuizApp {
    constructor() {
        this.currentQuestions = [];
        this.currentIndex = 0;
        this.score = 0;
        this.user = {};
        this.timer = null;
        this.startTime = null;

        // DOM елементи
        this.regSection = document.getElementById('registration-section');
        this.quizSection = document.getElementById('quiz-section');
        this.resultSection = document.getElementById('result-section');
        this.questionContainer = document.getElementById('question-container');
        this.headerName = document.getElementById('display-name');
        this.headerGroup = document.getElementById('display-group');
        
        this.init();
    }

    init() {
        // Обробка форми реєстрації 
        document.getElementById('auth-form').addEventListener('submit', (e) => this.startQuiz(e));
        
        // Навігація
        document.getElementById('next-btn').addEventListener('click', () => this.nextQuestion());
        document.getElementById('restart-btn').addEventListener('click', () => location.reload());
        document.getElementById('clear-history-btn').addEventListener('click', () => {
            localStorage.removeItem('quizHistory');
            this.renderHistory();
        });

        // Завантаження історії при старті
        this.renderHistory();
    }

    startQuiz(e) {
        e.preventDefault(); // Зупиняємо перезавантаження сторінки
        console.log("Кнопку натиснуто, починаємо валідацію...");

        const formData = new FormData(e.target);
        this.user.name = formData.get('username');
        this.user.group = formData.get('group');
        const difficulty = formData.get('difficulty');

        console.log("Дані форми:", this.user.name, this.user.group, difficulty);

        // Перевірка, чи всі поля заповнені
        if(!this.user.name || !this.user.group || !difficulty) {
            alert("Будь ласка, заповніть всі поля та оберіть складність!");
            return;
        }

        // Перевірка, чи існує банк питань для вибраної складності
        if (!questionsBank[difficulty]) {
            console.error("Помилка: Не знайдено питань для рівня " + difficulty);
            alert("Помилка завантаження питань. Перевірте консоль.");
            return;
        }

        // Оновлення Header
        this.headerName.textContent = this.user.name;
        this.headerGroup.textContent = this.user.group;

        // Підготовка питань
        const pool = questionsBank[difficulty];
        // Клонуємо масив, щоб не псувати оригінал, і перемішуємо
        this.currentQuestions = [...pool].sort(() => Math.random() - 0.5).slice(0, 10);
        this.totalQuestions = this.currentQuestions.length;

        if (this.totalQuestions === 0) {
            alert("Банк питань порожній!");
            return;
        }

        // Перемикання інтерфейсу (Приховуємо форму, показуємо тест)
        this.regSection.classList.add('hidden'); // Додаємо клас hidden формі
        this.quizSection.classList.remove('hidden'); // Прибираємо клас hidden у тесту
        this.regSection.style.display = 'none'; // Дублюємо стилями для надійності
        this.quizSection.style.display = 'block';

        // Запуск таймера
        this.startTime = new Date();
        if (this.timer) clearInterval(this.timer);
        this.timer = setInterval(() => this.updateTimer(), 1000);

        console.log("Тест успішно запущено");
        this.renderQuestion();
    }

    updateTimer() {
        const now = new Date();
        const diff = Math.floor((now - this.startTime) / 1000);
        const min = String(Math.floor(diff / 60)).padStart(2, '0');
        const sec = String(diff % 60).padStart(2, '0');
        document.getElementById('time-spent').textContent = `${min}:${sec}`;
    }

    renderQuestion() {
        if (this.currentIndex >= this.totalQuestions) {
            this.finishQuiz();
            return;
        }

        const q = this.currentQuestions[this.currentIndex];
        document.getElementById('current-question-num').textContent = this.currentIndex + 1;
        
        this.questionContainer.innerHTML = `<div class="question-card" id="q-card">
            ${q.render(this.currentIndex)}
        </div>`;
    }

    nextQuestion() {
        const q = this.currentQuestions[this.currentIndex];
        const card = document.getElementById('q-card');
        
        // Перевірка та нарахування балів
        const points = q.checkAnswer(card);
        this.score += points;

        this.currentIndex++;
        this.renderQuestion();
    }

    finishQuiz() {
        clearInterval(this.timer);
        this.quizSection.classList.add('hidden');
        this.resultSection.classList.remove('hidden');

        // Виведення результатів
        document.getElementById('final-score').textContent = this.score;
        
        // Збереження в LocalStorage 
        const resultRecord = {
            date: new Date().toLocaleString(),
            name: this.user.name,
            group: this.user.group,
            score: this.score,
            maxScore: this.currentQuestions.reduce((acc, q) => acc + q.points, 0)
        };
        
        this.saveResult(resultRecord);
        this.renderHistory();
    }

    saveResult(record) {
        let history = JSON.parse(localStorage.getItem('quizHistory')) || [];
        history.push(record);
        localStorage.setItem('quizHistory', JSON.stringify(history));
    }

    renderHistory() {
        const list = document.getElementById('history-list');
        list.innerHTML = '';
        const history = JSON.parse(localStorage.getItem('quizHistory')) || [];
        
        history.reverse().forEach(rec => { // Показувати нові зверху
            const li = document.createElement('li');
            li.textContent = `${rec.date} - ${rec.name} (${rec.group}): ${rec.score} / ${rec.maxScore} балів`;
            list.appendChild(li);
        });
    }
}

// Запуск додатку
document.addEventListener('DOMContentLoaded', () => {
    new QuizApp();
});
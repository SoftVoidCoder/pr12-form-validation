// ---------- регулярные выражения (без флага g, их используем в test) ----------

const RE = {
  login: /^[A-Za-z][A-Za-z0-9_]{3,15}$/,
  emailBase: /^[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[A-Za-z]{2,}$/,
  // то же самое, но с запретом временных доменов через негативный просмотр вперёд
  email: /^(?!.*@(?:temp\.com|mailinator\.com)$)[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[A-Za-z]{2,}$/i,
  date: /^(?<day>\d{2})\.(?<month>\d{2})\.(?<year>\d{4})$/,
  phone: /^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/,
  card: /^\d{4} \d{4} \d{4} \d{4}$/,
  password: /^(?=.{8,}$)(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])(?!.*\s).*$/,
};

const PASSWORD_RULES = {
  length: /^.{8,}$/,
  lower: /[a-z]/,
  upper: /[A-Z]/,
  digit: /\d/,
  special: /[!@#$%^&*]/,
};

const FIELDS = ['login', 'email', 'birth', 'phone', 'card', 'password', 'confirm'];

const form = document.getElementById('reg-form');
const input = (name) => document.getElementById(name);

// ---------- автоформатирование ----------

function formatPhoneInput(value) {
  let digits = value.replace(/\D/g, '');
  if (!digits) return '';
  digits = digits.replace(/^[78]/, '7');
  if (!digits.startsWith('7')) digits = '7' + digits;
  const rest = digits.slice(1, 11);

  return rest.replace(/^(\d{0,3})(\d{0,3})(\d{0,2})(\d{0,2})$/, (m, a, b, c, d) => {
    let out = '+7';
    if (a) out += ` (${a}`;
    if (b) out += `) ${b}`;
    if (c) out += `-${c}`;
    if (d) out += `-${d}`;
    return out;
  }) || '+7';
}

function formatCardInput(value) {
  return value.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatDateInput(value) {
  const digits = value.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return digits.replace(/(\d{2})(\d+)/, '$1.$2');
  return digits.replace(/(\d{2})(\d{2})(\d+)/, '$1.$2.$3');
}

const FORMATTERS = {
  phone: formatPhoneInput,
  card: formatCardInput,
  birth: formatDateInput,
};

// ---------- проверки (возвращают текст ошибки или пустую строку) ----------

function checkLogin(value) {
  if (!value) return 'Введите логин';
  if (!RE.login.test(value)) {
    return 'От 4 до 16 символов, начинается с латинской буквы, дальше буквы, цифры и _';
  }
  return '';
}

function checkEmail(value) {
  if (!value) return 'Введите email';
  if (!RE.emailBase.test(value)) return 'Некорректный адрес почты';
  if (!RE.email.test(value)) return 'Временные почтовые домены (temp.com, mailinator.com) запрещены';
  return '';
}

function checkBirth(value) {
  if (!value) return 'Введите дату рождения';
  const match = value.match(RE.date);
  if (!match) return 'Формат даты: ДД.ММ.ГГГГ';

  const day = Number(match.groups.day);
  const month = Number(match.groups.month);
  const year = Number(match.groups.year);
  const currentYear = new Date().getFullYear();
  if (year < 1920 || year > currentYear) return `Год должен быть от 1920 до ${currentYear}`;

  const date = new Date(year, month - 1, day);
  const exists = date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  if (!exists) return 'Такой даты не существует';
  if (date > new Date()) return 'Дата рождения не может быть в будущем';
  return '';
}

function checkPhone(value) {
  if (!value) return 'Введите телефон';
  if (!RE.phone.test(value)) return 'Формат: +7 (999) 123-45-67';
  return '';
}

function checkCard(value) {
  if (!value) return 'Введите номер карты';
  if (!RE.card.test(value)) return 'Нужно 16 цифр: 1234 5678 9012 3456';
  return '';
}

function checkPassword(value) {
  if (!value) return 'Введите пароль';
  if (/\s/.test(value)) return 'Пароль не должен содержать пробелы';
  if (!RE.password.test(value)) return 'Пароль не выполняет все требования из списка ниже';
  return '';
}

function checkConfirm(value) {
  if (!value) return 'Повторите пароль';
  if (value !== input('password').value) return 'Пароли не совпадают';
  return '';
}

const CHECKS = {
  login: checkLogin,
  email: checkEmail,
  birth: checkBirth,
  phone: checkPhone,
  card: checkCard,
  password: checkPassword,
  confirm: checkConfirm,
};

// ---------- вывод ----------

function showFieldState(name, error) {
  const el = input(name);
  el.classList.toggle('invalid', Boolean(error));
  el.classList.toggle('valid', !error);
  document.getElementById(name + '-error').textContent = error;
}

function validateField(name) {
  const value = name === 'password' || name === 'confirm' ? input(name).value : input(name).value.trim();
  const error = CHECKS[name](value);
  showFieldState(name, error);
  return !error;
}

function getCardSystem(value) {
  const systems = { 2: 'Мир', 4: 'Visa', 5: 'Mastercard' };
  const first = value.replace(/\D/g, '')[0];
  if (!first) return '';
  return systems[first] || 'Неизвестная';
}

function updateChecklist(value) {
  let passed = 0;
  for (const li of document.querySelectorAll('#checklist li')) {
    const ok = PASSWORD_RULES[li.dataset.rule].test(value);
    li.classList.toggle('ok', ok);
    if (ok) passed++;
  }

  const strength = document.getElementById('strength');
  strength.className = 'strength';
  if (!value) {
    strength.textContent = 'Сложность: —';
  } else if (passed <= 2) {
    strength.textContent = 'Сложность: Слабый';
    strength.classList.add('weak');
  } else if (passed <= 4) {
    strength.textContent = 'Сложность: Средний';
    strength.classList.add('medium');
  } else {
    strength.textContent = 'Сложность: Надёжный';
    strength.classList.add('strong');
  }
}

function maskCard(card) {
  // каждая группа из 4 цифр, после которой идёт пробел, заменяется на ****
  return card.replace(/\d{4}(?= )/g, '****');
}

function toIsoDate(date) {
  return date.replace(/^(\d{2})\.(\d{2})\.(\d{4})$/, '$3-$2-$1');
}

function renderResult() {
  const card = input('card').value;
  const rows = [
    ['Логин', input('login').value.trim()],
    ['Email', input('email').value.trim()],
    ['Дата рождения', toIsoDate(input('birth').value)],
    ['Телефон', input('phone').value],
    ['Карта', `${maskCard(card)} (${getCardSystem(card)})`],
    ['Пароль', 'Пароль задан'],
  ];

  const box = document.createElement('div');
  box.className = 'result-card';
  const h = document.createElement('h2');
  h.textContent = 'Регистрация выполнена';
  box.append(h);

  for (const [label, value] of rows) {
    const p = document.createElement('p');
    const b = document.createElement('b');
    b.textContent = label + ': ';
    p.append(b, value);
    box.append(p);
  }
  document.getElementById('result').replaceChildren(box);
}

// ---------- события ----------

function handleInput(name) {
  const el = input(name);
  if (FORMATTERS[name]) el.value = FORMATTERS[name](el.value);

  if (name === 'card') document.getElementById('card-system').textContent = getCardSystem(el.value);
  if (name === 'password') {
    updateChecklist(el.value);
    if (input('confirm').value) validateField('confirm');
  }
  validateField(name);
}

function handleSubmit(event) {
  event.preventDefault();
  const invalid = FIELDS.filter((name) => !validateField(name));
  if (invalid.length) {
    document.getElementById('result').replaceChildren();
    input(invalid[0]).focus();
    return;
  }
  renderResult();
}

for (const name of FIELDS) {
  input(name).addEventListener('input', () => handleInput(name));
  input(name).addEventListener('blur', () => validateField(name));
}
form.addEventListener('submit', handleSubmit);

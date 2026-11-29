const authView = document.querySelector('#auth-view');
const dashboardView = document.querySelector('#dashboard-view');
const loginForm = document.querySelector('#login-form');
const registerForm = document.querySelector('#register-form');
const studentForm = document.querySelector('#student-form');
const studentRows = document.querySelector('#student-rows');
const filterForm = document.querySelector('#filter-form');
const studentDialog = document.querySelector('#student-dialog');
const toast = document.querySelector('#toast');

const state = {
  token: null,
  user: null,
  page: 1,
  pages: 1,
  limit: 10,
  loginMode: 'standard',
  editingStudentId: null,
  toastTimer: null
};

function readSession() {
  try {
    const saved = JSON.parse(sessionStorage.getItem('campusdesk-session'));
    if (saved && typeof saved.token === 'string' && saved.user) {
      state.token = saved.token;
      state.user = saved.user;
    }
  } catch {
    sessionStorage.removeItem('campusdesk-session');
  }
}

function saveSession(token, user) {
  state.token = token;
  state.user = user;
  sessionStorage.setItem('campusdesk-session', JSON.stringify({ token, user }));
}

function clearSession() {
  state.token = null;
  state.user = null;
  sessionStorage.removeItem('campusdesk-session');
}

async function api(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (state.token) headers.set('Authorization', `Bearer ${state.token}`);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response;
  try {
    response = await fetch(path, { ...options, headers });
  } catch {
    throw new Error('Could not reach the server. Check that the API is running.');
  }

  const result = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && state.token) {
      clearSession();
      showAuthView();
    }
    throw new Error(result?.message || 'Something went wrong. Please try again.');
  }
  return result.data;
}

function showAuthView() {
  dashboardView.classList.add('is-hidden');
  authView.classList.remove('is-hidden');
}

function showDashboard() {
  authView.classList.add('is-hidden');
  dashboardView.classList.remove('is-hidden');
  const isAdmin = state.user.role === 'admin';
  document.querySelector('#account-email').textContent = state.user.email;
  document.querySelector('#account-role').textContent = `${state.user.role} account`;
  document.querySelector('#account-avatar').textContent = (state.user.email[0] || 'S').toUpperCase();
  document.querySelector('#add-student-button').classList.toggle('is-hidden', !isAdmin);
  document.querySelector('#actions-heading').classList.toggle('is-hidden', !isAdmin);
}

function setAuthTab(tab) {
  const isLogin = tab === 'login';
  state.loginMode = 'standard';
  loginForm.classList.toggle('is-hidden', !isLogin);
  registerForm.classList.toggle('is-hidden', isLogin);
  document.querySelector('#login-tab').classList.toggle('is-active', isLogin);
  document.querySelector('#register-tab').classList.toggle('is-active', !isLogin);
  document.querySelector('#login-tab').setAttribute('aria-selected', String(isLogin));
  document.querySelector('#register-tab').setAttribute('aria-selected', String(!isLogin));
  document.querySelector('#auth-eyebrow').textContent = isLogin ? 'WELCOME' : 'GET STARTED';
  document.querySelector('#auth-title').textContent = isLogin ? 'Sign in to your workspace' : 'Create your account';
  document.querySelector('#auth-subtitle').textContent = isLogin
    ? 'Enter your account details to continue.'
    : 'A few details and you’re ready to get started.';
  loginForm.elements.namedItem('email').placeholder = 'you@school.edu';
  document.querySelector('#login-error').textContent = '';
  document.querySelector('#register-error').textContent = '';
}

function showAdminLogin() {
  setAuthTab('login');
  state.loginMode = 'admin';
  document.querySelector('#auth-eyebrow').textContent = 'ADMIN ACCESS';
  document.querySelector('#auth-title').textContent = 'Administrator sign in';
  document.querySelector('#auth-subtitle').textContent = 'Sign in with an administrator account to manage student records.';
  loginForm.elements.namedItem('email').placeholder = 'admin@school.edu';
}

function showToast(message, isError = false) {
  window.clearTimeout(state.toastTimer);
  toast.textContent = message;
  toast.classList.toggle('is-error', isError);
  toast.classList.add('is-visible');
  state.toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 3200);
}

function formValues(form) {
  return Object.fromEntries(new FormData(form).entries());
}

function buildQuery() {
  const values = formValues(filterForm);
  const params = new URLSearchParams({
    page: String(state.page),
    limit: String(state.limit),
    sort: values.sort || 'createdAt',
    order: values.order || 'desc'
  });

  ['city', 'department', 'minMarks', 'minAge', 'maxAge'].forEach((key) => {
    const value = values[key]?.trim();
    if (value) params.set(key, value);
  });
  return params;
}

async function loadStudents() {
  const rows = document.createElement('tr');
  const loadingCell = document.createElement('td');
  loadingCell.colSpan = state.user.role === 'admin' ? 6 : 5;
  loadingCell.className = 'empty-state';
  loadingCell.textContent = 'Loading student records…';
  rows.append(loadingCell);
  studentRows.replaceChildren(rows);
  document.querySelector('#list-status').textContent = 'Loading…';

  try {
    const result = await api(`/api/students?${buildQuery()}`);
    state.pages = result.pagination.pages;
    document.querySelector('#student-count').textContent = result.pagination.total;
    document.querySelector('#page-label').textContent = `Page ${state.page} of ${Math.max(state.pages, 1)}`;
    document.querySelector('#previous-page').disabled = state.page <= 1;
    document.querySelector('#next-page').disabled = state.page >= state.pages;
    document.querySelector('#list-status').textContent = result.pagination.total === 1
      ? '1 student found'
      : `${result.pagination.total} students found`;
    renderStudents(result.students);
  } catch (error) {
    document.querySelector('#list-status').textContent = '';
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = state.user?.role === 'admin' ? 6 : 5;
    cell.className = 'empty-state';
    cell.textContent = error.message;
    row.append(cell);
    studentRows.replaceChildren(row);
  }
}

function renderStudents(students) {
  if (students.length === 0) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = state.user.role === 'admin' ? 6 : 5;
    cell.className = 'empty-state';
    cell.textContent = 'No students match these filters. Try changing your search.';
    row.append(cell);
    studentRows.replaceChildren(row);
    return;
  }

  const fragment = document.createDocumentFragment();
  students.forEach((student) => {
    const row = document.createElement('tr');

    const identityCell = document.createElement('td');
    const identity = document.createElement('div');
    identity.className = 'student-cell';
    const avatar = document.createElement('span');
    avatar.className = 'student-avatar';
    avatar.textContent = initials(student.name);
    const copy = document.createElement('span');
    copy.className = 'student-cell-copy';
    const name = document.createElement('strong');
    name.textContent = student.name;
    const email = document.createElement('span');
    email.textContent = student.email;
    copy.append(name, email);
    identity.append(avatar, copy);
    identityCell.append(identity);

    const departmentCell = document.createElement('td');
    const department = document.createElement('span');
    department.className = 'department-pill';
    department.textContent = student.department;
    departmentCell.append(department);

    const cityCell = document.createElement('td');
    cityCell.textContent = student.city;
    const ageCell = document.createElement('td');
    ageCell.textContent = String(student.age);
    const marksCell = document.createElement('td');
    const marks = document.createElement('span');
    marks.className = 'marks-value';
    marks.textContent = `${student.marks}%`;
    marksCell.append(marks);
    row.append(identityCell, departmentCell, cityCell, ageCell, marksCell);

    if (state.user.role === 'admin') {
      const actionsCell = document.createElement('td');
      const actions = document.createElement('div');
      actions.className = 'row-actions';
      const editButton = document.createElement('button');
      editButton.className = 'row-action';
      editButton.type = 'button';
      editButton.textContent = 'Edit';
      editButton.addEventListener('click', () => openStudentDialog(student));
      const deleteButton = document.createElement('button');
      deleteButton.className = 'row-action delete';
      deleteButton.type = 'button';
      deleteButton.textContent = 'Delete';
      deleteButton.addEventListener('click', () => deleteStudent(student));
      actions.append(editButton, deleteButton);
      actionsCell.append(actions);
      row.append(actionsCell);
    }

    fragment.append(row);
  });
  studentRows.replaceChildren(fragment);
}

function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || '').join('');
}

function openStudentDialog(student = null) {
  state.editingStudentId = student?._id || null;
  document.querySelector('#dialog-title').textContent = student ? 'Edit student' : 'Add a student';
  document.querySelector('#save-student-button').textContent = student ? 'Save changes' : 'Save student';
  document.querySelector('#student-form-error').textContent = '';
  studentForm.reset();
  if (student) {
    Object.entries(student).forEach(([key, value]) => {
      if (studentForm.elements.namedItem(key)) {
        studentForm.elements.namedItem(key).value = value;
      }
    });
  }
  studentDialog.showModal();
  studentForm.elements.namedItem('name').focus();
}

async function deleteStudent(student) {
  if (!window.confirm(`Delete ${student.name}'s record? This cannot be undone.`)) return;
  try {
    await api(`/api/students/${encodeURIComponent(student._id)}`, { method: 'DELETE' });
    showToast('Student record deleted.');
    await loadStudents();
  } catch (error) {
    showToast(error.message, true);
  }
}

document.querySelector('#login-tab').addEventListener('click', () => setAuthTab('login'));
document.querySelector('#register-tab').addEventListener('click', () => setAuthTab('register'));
document.querySelector('#admin-login-button').addEventListener('click', showAdminLogin);

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const errorElement = document.querySelector('#login-error');
  const button = loginForm.querySelector('button[type="submit"]');
  errorElement.textContent = '';
  button.disabled = true;
  try {
    const result = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(formValues(loginForm))
    });
    if (state.loginMode === 'admin' && result.user.role !== 'admin') {
      throw new Error('This account does not have admin access.');
    }

    saveSession(result.token, result.user);
    loginForm.reset();
    showDashboard();
    await loadStudents();
  } catch (error) {
    errorElement.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

registerForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const errorElement = document.querySelector('#register-error');
  const button = registerForm.querySelector('button[type="submit"]');
  errorElement.textContent = '';
  button.disabled = true;
  try {
    const result = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(formValues(registerForm))
    });
    const email = registerForm.elements.namedItem('email').value;
    registerForm.reset();
    loginForm.elements.namedItem('email').value = email;
    setAuthTab('login');
    showToast(result.message || 'Account created. Sign in to continue.');
  } catch (error) {
    errorElement.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

filterForm.addEventListener('submit', (event) => {
  event.preventDefault();
  state.page = 1;
  loadStudents();
});

document.querySelector('#clear-filters-button').addEventListener('click', () => {
  filterForm.reset();
  state.page = 1;
  loadStudents();
});

document.querySelector('#refresh-button').addEventListener('click', loadStudents);
document.querySelector('#add-student-button').addEventListener('click', () => openStudentDialog());
document.querySelector('#previous-page').addEventListener('click', () => {
  if (state.page > 1) {
    state.page -= 1;
    loadStudents();
  }
});
document.querySelector('#next-page').addEventListener('click', () => {
  if (state.page < state.pages) {
    state.page += 1;
    loadStudents();
  }
});

document.querySelector('#logout-button').addEventListener('click', () => {
  clearSession();
  showAuthView();
  setAuthTab('login');
  showToast('You have signed out.');
});

document.querySelector('#close-dialog-button').addEventListener('click', () => studentDialog.close());
document.querySelector('#cancel-dialog-button').addEventListener('click', () => studentDialog.close());

studentForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const errorElement = document.querySelector('#student-form-error');
  const button = document.querySelector('#save-student-button');
  errorElement.textContent = '';
  button.disabled = true;

  const values = formValues(studentForm);
  const payload = {
    ...values,
    age: Number(values.age),
    marks: Number(values.marks)
  };
  const editing = Boolean(state.editingStudentId);

  try {
    await api(
      editing ? `/api/students/${encodeURIComponent(state.editingStudentId)}` : '/api/students',
      {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify(payload)
      }
    );
    studentDialog.close();
    showToast(editing ? 'Student record updated.' : 'Student added to the directory.');
    await loadStudents();
  } catch (error) {
    errorElement.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

async function start() {
  try {
    const config = await api('/api/config');
    const roleField = registerForm.elements.namedItem('role').closest('.field');
    roleField.classList.toggle('is-hidden', !config.allowAdminRegistration);
  } catch (error) {
    showToast(error.message, true);
  }

  readSession();
  if (!state.token || !state.user) {
    showAuthView();
    return;
  }

  showDashboard();
  await loadStudents();
}

start();

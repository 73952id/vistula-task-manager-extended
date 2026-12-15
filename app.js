import { listRows, request } from './api.js';

const taskForm = document.querySelector('#task-form');
const categoryForm = document.querySelector('#category-form');
const categoryFilter = document.querySelector('#category-filter');
const statusFilter = document.querySelector('#status-filter');
const studentFilter = document.querySelector('#student-filter');
const taskList = document.querySelector('#tasks');
const status = document.querySelector('#status');
const cancel = document.querySelector('#cancel');
const title = taskForm.elements.namedItem('title');
const category = taskForm.elements.namedItem('category');
let tasks = [];
let categories = [];
let editingId = null;
let busy = true;

function report(message, error = false) {
  status.textContent = message;
  status.dataset.error = String(error);
}

function setBusy(value) {
  busy = value;
  taskForm.querySelector('button[type="submit"]').disabled = busy || !category.value;
  categoryForm.querySelector('button').disabled = busy;
  taskList.querySelectorAll('button').forEach(button => { button.disabled = busy; });
}

function renderCategories() {
  const priorCategory = category.value;
  const priorFilter = categoryFilter.value;
  category.replaceChildren(new Option('Select a category', ''));
  categoryFilter.replaceChildren(new Option('All categories', ''));
  const items = categories.map(item => {
    category.add(new Option(item.name, item.id));
    categoryFilter.add(new Option(item.name, item.id));
    const li = document.createElement('li');
    li.textContent = item.name;
    return li;
  });
  document.querySelector('#categories').replaceChildren(...items);
  category.value = priorCategory || String(categories[0]?.id ?? '');
  categoryFilter.value = priorFilter;
}

function button(label, action) {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = 'secondary';
  element.textContent = label;
  element.disabled = busy;
  element.addEventListener('click', action);
  return element;
}


function renderTasks() {
  const visible = tasks.filter(task =>
  (!categoryFilter.value || String(task.category_id) === categoryFilter.value) &&
  (!statusFilter.value || String(task.completed) === statusFilter.value) &&
  (!studentFilter.value || String(task.user_id) === studentFilter.value)
);
  taskList.replaceChildren(...visible.map(task => {
    const row = document.createElement('li');
    row.className = 'task';
    const details = document.createElement('div');
    const heading = document.createElement('strong');
    heading.textContent = task.title;
    const metadata = document.createElement('small');
    metadata.textContent = task.category.name + ' · ' + (task.completed ? 'Completed' : 'Incomplete');
    details.append(heading, metadata);
    const actions = document.createElement('div');
    actions.className = 'actions';
    actions.append(
      button(task.completed ? 'Reopen' : 'Complete', () =>
        mutate(() => saveTask('PATCH', task.id, { completed: !task.completed }), 'Task updated.')),
      button('Edit', () => editTask(task)),
      button('Delete', () => {
        if (window.confirm('Delete “' + task.title + '”?')) {
          mutate(async () => {
            await changeTask('DELETE', task.id);
            tasks = tasks.filter(item => item.id !== task.id);
            if (editingId === task.id) resetTaskForm();
          }, 'Task deleted.');
        }
      })
    );
    row.append(details, actions);
    return row;
  }));
  document.querySelector('#empty').hidden = visible.length > 0;
}

function editTask(task) {
  editingId = task.id;
  title.value = task.title;
  category.value = String(task.category_id);
  document.querySelector('#task-form-title').textContent = 'Edit task';
  cancel.hidden = false;
  title.focus();
}

function resetTaskForm() {
  editingId = null;
  title.value = '';
  category.value = String(categories[0]?.id ?? '');
  document.querySelector('#task-form-title').textContent = 'New task';
  cancel.hidden = true;
}

async function changeTask(method, id, body) {
  const taskSelect = 'id,title,completed,category_id,user_id,category:extended_categories(name)';
  const query = method === 'DELETE' ? { select: 'id' } : { select: taskSelect };
  if (id !== null) query.id = 'eq.' + id;
  const [row] = await request('extended_tasks', { method, query, body });
  if (!row) {
    tasks = tasks.filter(task => task.id !== id);
    if (editingId === id) resetTaskForm();
    renderTasks();
    throw new Error('This task is no longer available.');
  }
  return row;
}

async function saveTask(method, id, body) {
  const updated = await changeTask(method, id, body);
  tasks = [updated, ...tasks.filter(task => task.id !== updated.id)]
    .sort((a, b) => b.id - a.id);
}

async function mutate(action, message) {
  if (busy) return;
  setBusy(true);
  try {
    await action();
    renderTasks();
    report(message);
  } catch (error) {
    report(error.message, true);
  } finally {
    setBusy(false);
  }
}

taskForm.addEventListener('submit', event => {
  event.preventDefault();
  const taskTitle = title.value.trim();
  if (!taskTitle || !category.value) {
    report('Enter a task title and choose a category.', true);
    return;
  }
  mutate(async () => {
    await saveTask(editingId === null ? 'POST' : 'PATCH', editingId, {
  title: taskTitle,
  category_id: Number(category.value),
  ...(studentFilter.value ? { user_id: Number(studentFilter.value) } : {})
});
    resetTaskForm();
  }, 'Task saved.');
});

categoryForm.addEventListener('submit', event => {
  event.preventDefault();
  const name = categoryForm.elements.namedItem('name').value.trim();
  if (!name) {
    report('Enter a category name.', true);
    return;
  }
  mutate(async () => {
    const [item] = await request('extended_categories', { method: 'POST', body: { name } });
    categories.push(item);
    categories.sort((a, b) => a.name.localeCompare(b.name));
    categoryForm.reset();
    renderCategories();
  }, 'Category added.');
});

cancel.addEventListener('click', () => {
  resetTaskForm();
  setBusy(busy);
});
category.addEventListener('change', () => setBusy(busy));
categoryFilter.addEventListener('change', renderTasks);
statusFilter.addEventListener('change', renderTasks);
studentFilter.addEventListener('change', renderTasks);

try {
  tasks = (await listRows('extended_tasks',
    'id,title,completed,category_id,user_id,category:extended_categories(name)')).reverse();
  categories = (await listRows('extended_categories', 'id,name'))
    .sort((a, b) => a.name.localeCompare(b.name));
  renderCategories();
  for (const student of await listRows('users', 'id,name')) {
  studentFilter.add(new Option(student.name, student.id));
  }
  renderTasks();
  setBusy(false);
  report('');
} catch (error) {
  report(error.message, true);
}

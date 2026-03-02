// ── State ──────────────────────────────────────────────────────────────────
let entries = JSON.parse(localStorage.getItem('internEntries') || '[]');
let goal    = parseFloat(localStorage.getItem('internGoal')    || '240');

// ── Init ────────────────────────────────────────────────────────────────────
const goalInput = document.getElementById('goalInput');
goalInput.value = goal;

// Set today as default date
document.getElementById('inputDate').value = new Date().toISOString().split('T')[0];

// ── Event Listeners ─────────────────────────────────────────────────────────
goalInput.addEventListener('input', () => {
  goal = parseFloat(goalInput.value) || 1;
  localStorage.setItem('internGoal', goal);
  render();
});

// ── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Returns the difference in hours between two "HH:MM" strings.
 * Automatically deducts the 12:00 PM – 1:00 PM lunch break if the
 * shift overlaps with that window. Handles overnight shifts too.
 */
function timeDiff(t1, t2) {
  const [h1, m1] = t1.split(':').map(Number);
  const [h2, m2] = t2.split(':').map(Number);
  const startMins = h1 * 60 + m1;
  let   endMins   = h2 * 60 + m2;

  // Handle overnight
  if (endMins <= startMins) endMins += 1440;

  // Deduct lunch 12:00–13:00 overlap
  const lunchStart   = 12 * 60; // 720
  const lunchEnd     = 13 * 60; // 780
  const overlapStart = Math.max(startMins, lunchStart);
  const overlapEnd   = Math.min(endMins,   lunchEnd);
  const lunchDeduct  = Math.max(0, overlapEnd - overlapStart);

  const totalMins = (endMins - startMins) - lunchDeduct;
  return totalMins / 60;
}

/** "2024-05-01" → "05/01/2024" */
function formatDate(d) {
  const [y, m, day] = d.split('-');
  return `${m}/${day}/${y}`;
}

/** "14:30" → "2:30 PM" */
function formatTime(t) {
  const [h, m] = t.split(':').map(Number);
  const meridiem = h >= 12 ? 'PM' : 'AM';
  return `${((h % 12) || 12)}:${String(m).padStart(2, '0')} ${meridiem}`;
}

// ── CRUD ─────────────────────────────────────────────────────────────────────

function addEntry() {
  const date    = document.getElementById('inputDate').value;
  const timeIn  = document.getElementById('inputIn').value;
  const timeOut = document.getElementById('inputOut').value;
  const note    = document.getElementById('inputNote').value.trim();
  const msg     = document.getElementById('formMsg');

  if (!date || !timeIn || !timeOut) {
    showMsg(msg, 'Please fill in date, time in & out.');
    return;
  }

  const hours = timeDiff(timeIn, timeOut);
  if (hours <= 0) {
    showMsg(msg, 'Time out must be after time in.');
    return;
  }

  entries.push({ id: Date.now(), date, timeIn, timeOut, hours, note });
  entries.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  save();
  render();

  // Reset inputs
  document.getElementById('inputIn').value   = '';
  document.getElementById('inputOut').value  = '';
  document.getElementById('inputNote').value = '';

  showMsg(msg, `✓ +${hours.toFixed(2)} hrs added`);
}

function deleteEntry(id) {
  entries = entries.filter(e => e.id !== id);
  save();
  render();
}

function clearAll() {
  if (!entries.length) return;
  if (confirm('Clear all logged sessions?')) {
    entries = [];
    save();
    render();
  }
}

function save() {
  localStorage.setItem('internEntries', JSON.stringify(entries));
}

// ── UI Helpers ───────────────────────────────────────────────────────────────

function showMsg(el, text, duration = 2500) {
  el.textContent = text;
  setTimeout(() => (el.textContent = ''), duration);
}

// ── Render ───────────────────────────────────────────────────────────────────

function render() {
  const total = entries.reduce((s, e) => s + e.hours, 0);
  const avg   = entries.length ? total / entries.length : 0;
  const pct   = Math.min((total / goal) * 100, 100);

  document.getElementById('totalHours').textContent    = total.toFixed(2);
  document.getElementById('totalSessions').textContent = entries.length;
  document.getElementById('hoursRemaining').textContent = Math.max(goal - total, 0).toFixed(2);
  document.getElementById('progressBar').style.width   = pct + '%';
  document.getElementById('goalPct').textContent       = pct.toFixed(1) + '%';

  const container = document.getElementById('logContainer');

  if (!entries.length) {
    container.innerHTML = `
      <div class="empty-state">
        No sessions logged yet.<br>Add your first entry above.
      </div>`;
    return;
  }

  container.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Date</th>
          <th>Time In</th>
          <th>Time Out</th>
          <th>Hours</th>
          <th>Notes</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        ${entries.map(e => `
          <tr>
            <td>${formatDate(e.date)}</td>
            <td>${formatTime(e.timeIn)}</td>
            <td>${formatTime(e.timeOut)}</td>
            <td><span class="hours-badge">${e.hours.toFixed(2)}</span></td>
            <td class="note-cell">${e.note || '—'}</td>
            <td>
              <button class="btn-danger" onclick="deleteEntry(${e.id})">✕</button>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>`;
}

// ── Bootstrap ────────────────────────────────────────────────────────────────
render();

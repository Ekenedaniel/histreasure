/* JesusTime Scores Tracker — Vanilla JS
   - Saves per teacher + session in localStorage
   - Allows adding students, entering T1/T2/T3 scores
   - Computes SUM and AVG (of available terms)
   - Export / Import JSON / CSV
*/

const selectors = {
  teacherEmail: document.getElementById('teacher-email'),
  btnSignin: document.getElementById('btn-signin'),
  sessionInput: document.getElementById('session-input'),
  btnAddStudent: document.getElementById('btn-add-student'),
  studentName: document.getElementById('student-name'),
  tableBody: document.querySelector('#scores-table tbody'),
  teacherLabel: document.getElementById('teacher-label'),
  sessionLabel: document.getElementById('session-label'),
  btnExportJSON: document.getElementById('btn-export-json'),
  btnImportJSON: document.getElementById('btn-import-json'),
  fileInput: document.getElementById('file-input'),
  btnExportCSV: document.getElementById('btn-export-csv'),
  btnClear: document.getElementById('btn-clear'),
  totalsDiv: document.getElementById('totals')
};

let appState = {
  teacher: null,
  session: null,
  students: [] // {id, name, t1, t2, t3}
};

function uid(){ return 'id'+Math.random().toString(36).slice(2,9) }

function storageKey(teacher, session){
  return `jesustime::${teacher}::${session}`;
}

function saveState(){
  if(!appState.teacher || !appState.session) return;
  const key = storageKey(appState.teacher, appState.session);
  localStorage.setItem(key, JSON.stringify(appState.students));
}

function loadState(){
  if(!appState.teacher || !appState.session) return;
  const key = storageKey(appState.teacher, appState.session);
  const raw = localStorage.getItem(key);
  appState.students = raw ? JSON.parse(raw) : [];
}

function signIn(){
  const email = selectors.teacherEmail.value.trim();
  if(!email){ alert('Enter teacher email or name'); return; }
  const session = selectors.sessionInput.value.trim();
  if(!session){ alert('Enter session (e.g. 2024/2025)'); return; }

  appState.teacher = email;
  appState.session = session;
  selectors.teacherLabel.textContent = email;
  selectors.sessionLabel.textContent = session;
  selectors.teacherEmail.disabled = true;
  selectors.sessionInput.disabled = true;
  selectors.btnSignin.textContent = 'Signed in';
  selectors.btnSignin.disabled = true;

  loadState();
  renderTable();
}

function addStudent(){
  const name = selectors.studentName.value.trim();
  if(!name){ alert('Student name required'); return; }
  const newStudent = { id: uid(), name, t1:null, t2:null, t3:null };
  appState.students.push(newStudent);
  selectors.studentName.value = '';
  saveState();
  renderTable();
}

function setScore(studentId, term, rawValue){
  // parse digit by digit safely:
  let s = String(rawValue||'').trim();
  if(s === '') {
    // clear
    updateStudentScore(studentId, term, null);
    return;
  }
  // allow numbers only (digits, decimal point)
  // Build number by characters (digit-by-digit protection)
  let filtered = '';
  for (const ch of s) {
    if ((ch >= '0' && ch <= '9') || ch === '.' || ch === '-') filtered += ch;
  }
  const num = Number(filtered);
  if(Number.isNaN(num)){ alert('Invalid numeric value'); return; }
  updateStudentScore(studentId, term, num);
}

function updateStudentScore(studentId, term, value){
  const st = appState.students.find(s => s.id === studentId);
  if(!st) return;
  if(term === 1) st.t1 = value;
  if(term === 2) st.t2 = value;
  if(term === 3) st.t3 = value;
  saveState();
  renderTable();
}

function deleteStudent(studentId){
  if(!confirm('Delete student?')) return;
  appState.students = appState.students.filter(s=>s.id !== studentId);
  saveState();
  renderTable();
}

function computeSumAndAvg(st){
  // treat only numeric terms
  const vals = [st.t1, st.t2, st.t3].filter(v => v !== null && v !== undefined && v !== '');
  const nums = vals.map(v => Number(v));
  const sum = nums.length ? nums.reduce((a,b)=>a+b,0) : 0;
  const avg = nums.length ? (sum / nums.length) : 0;
  return { sum, avg, count: nums.length };
}

function renderTable(){
  const tbody = selectors.tableBody;
  tbody.innerHTML = '';
  if(!appState.teacher || !appState.session){ tbody.innerHTML = '<tr><td colspan="7" style="padding:12px;color:#666">Sign in with teacher and session to begin</td></tr>'; selectors.totalsDiv.textContent=''; return; }

  if(appState.students.length === 0){
    tbody.innerHTML = '<tr><td colspan="7" style="padding:12px;color:#666">No students yet. Add a student on the left.</td></tr>';
    selectors.totalsDiv.textContent='';
    return;
  }

  let classTotalSum = 0;
  let classTotalCount = 0;

  for(const st of appState.students){
    const tr = document.createElement('tr');

    const tdName = document.createElement('td');
    tdName.textContent = st.name;
    tr.appendChild(tdName);

    // terms inputs
    for(let t=1;t<=3;t++){
      const td = document.createElement('td');
      const input = document.createElement('input');
      input.className = 'score';
      input.type = 'text';
      const val = t===1?st.t1:t===2?st.t2:st.t3;
      input.value = val === null || val === undefined ? '' : String(val);
      input.addEventListener('blur', (e)=> {
        setScore(st.id, t, e.target.value);
      });
      input.addEventListener('keydown', (e)=> {
        // allow Enter to blur (save)
        if(e.key === 'Enter'){ e.target.blur(); }
      });
      td.appendChild(input);
      tr.appendChild(td);
    }

    // SUM
    const sums = computeSumAndAvg(st);
    const tdSum = document.createElement('td');
    tdSum.textContent = sums.count ? (Number(sums.sum).toFixed(2)) : '';
    tr.appendChild(tdSum);

    // AVG
    const tdAvg = document.createElement('td');
    tdAvg.textContent = sums.count ? (Number(sums.avg).toFixed(2)) : '';
    tr.appendChild(tdAvg);

    classTotalSum += sums.sum;
    classTotalCount += sums.count;

    // Actions
    const tdAct = document.createElement('td');
    const del = document.createElement('button');
    del.className = 'action-delete';
    del.textContent = 'Delete';
    del.addEventListener('click', ()=> deleteStudent(st.id));
    tdAct.appendChild(del);
    tr.appendChild(tdAct);

    tbody.appendChild(tr);
  }

  // Totals summary
  const classAvg = classTotalCount ? (classTotalSum / classTotalCount) : 0;
  selectors.totalsDiv.textContent = `Class totals (sum of all student sums): ${classTotalSum.toFixed(2)} — Average of terms per available scores: ${classTotalCount ? classAvg.toFixed(2) : '—'}`;
}

/* Export / Import */
function exportJSON(){
  if(!appState.teacher || !appState.session){ alert('Sign in first'); return; }
  const payload = {
    meta: {
      teacher: appState.teacher,
      session: appState.session,
      subject: 'JesusTime',
      exportedAt: new Date().toISOString()
    },
    students: appState.students
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `JesusTime_${appState.teacher}_${appState.session}.json`.replace(/\s+/g,'_');
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}

function importJSONFile(file){
  const reader = new FileReader();
  reader.onload = function(e){
    try {
      const parsed = JSON.parse(e.target.result);
      if(!parsed || !parsed.meta || !parsed.students) { alert('Invalid file'); return; }

      // Merge or replace? We'll ask user — but cannot prompt deeper as per instructions; do replace for current teacher/session
      if(!appState.teacher || !appState.session){
        // adopt teacher/session from file
        appState.teacher = parsed.meta.teacher || appState.teacher;
        appState.session = parsed.meta.session || appState.session;
        selectors.teacherLabel.textContent = appState.teacher || '—';
        selectors.sessionLabel.textContent = appState.session || '—';
        selectors.teacherEmail.value = appState.teacher || '';
        selectors.sessionInput.value = appState.session || '';
      }

      appState.students = parsed.students;
      saveState();
      renderTable();
      alert('Imported successfully.');
    } catch(err){
      alert('Could not read file: ' + err.message);
    }
  };
  reader.readAsText(file);
}

function exportCSV(){
  if(!appState.teacher || !appState.session){ alert('Sign in first'); return; }
  // CSV header
  const lines = [];
  lines.push(['Student','T1','T2','T3','SUM','AVG'].join(','));
  for(const st of appState.students){
    const { sum, avg } = computeSumAndAvg(st);
    lines.push([
      `"${st.name.replace(/"/g,'""')}"`,
      st.t1 === null || st.t1 === undefined ? '' : String(st.t1),
      st.t2 === null || st.t2 === undefined ? '' : String(st.t2),
      st.t3 === null || st.t3 === undefined ? '' : String(st.t3),
      sum ? Number(sum).toFixed(2) : '',
      avg ? Number(avg).toFixed(2) : ''
    ].join(','));
  }
  const blob = new Blob([lines.join('\n')], {type:'text/csv'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `JesusTime_${appState.teacher}_${appState.session}.csv`.replace(/\s+/g,'_');
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}

function clearCurrent(){
  if(!appState.teacher || !appState.session){ alert('Sign in first'); return; }
  if(!confirm('Clear ALL students and scores for this teacher & session? This cannot be undone.')) return;
  appState.students = [];
  saveState();
  renderTable();
}

/* wire events */
selectors.btnSignin.addEventListener('click', signIn);
selectors.btnAddStudent.addEventListener('click', addStudent);
selectors.btnExportJSON.addEventListener('click', exportJSON);
selectors.btnImportJSON.addEventListener('click', ()=> selectors.fileInput.click());
selectors.fileInput.addEventListener('change', (ev)=>{
  const f = ev.target.files[0];
  if(f) importJSONFile(f);
  ev.target.value = '';
});
selectors.btnExportCSV.addEventListener('click', exportCSV);
selectors.btnClear.addEventListener('click', clearCurrent);

/* On load: if only one saved teacher/session found, optionally prefill - we'll keep it manual */
renderTable();

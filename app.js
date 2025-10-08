/* app.js — application logic for the Synapse Squad prototype
   - On-device sentiment analysis (heuristic)
   - LocalStorage diary
   - Chart.js integration for nicer charts
*/

const positiveWords = ["calm","happy","good","fine","great","okay","relieved","better","optimistic","hopeful","confident","relaxed","joy","content"];
const negativeWords = ["sad","anxious","anxiety","stressed","stress","worried","depressed","lonely","angry","panic","panicking","overwhelmed","burnout","hopeless","suicid","helpless"];
const severeWords = ["suicide","kill myself","end my life","hurt myself","cant go on","worthless","no point","give up"];

function normalizeText(s){
  return s.toLowerCase().replace(/[^\w\s]/g,' ').replace(/\s+/g,' ').trim();
}

function analyzeText(s){
  const txt = normalizeText(s);
  const words = txt.split(' ').filter(Boolean);
  if(!words.length) return {score:0, label:'neutral', severity:0};

  let score = 0;
  let posCount=0, negCount=0;
  let severity = 0;

  for(const w of words){
    if(positiveWords.includes(w)){ score += 1; posCount++; }
    if(negativeWords.includes(w)){ score -= 1; negCount++; }
    if(severeWords.some(sw => w.includes(sw))){ severity = Math.max(severity, 2); }
  }

  const total = posCount + negCount;
  if(total > 0){
    score = Math.round((score / total) * 5);
  } else {
    score = 0;
  }

  let label = 'neutral';
  if(score >= 2) label = 'positive';
  else if(score <= -2) label = 'negative';
  else label = 'mixed';

  if(label === 'negative' && Math.abs(score) >= 4) severity = Math.max(severity,1);
  if(words.some(w=>w.includes('suicide')||w.includes('kill')) ) severity = 2;

  return {score,label,severity,posCount,negCount,rawWords:words};
}

/* === UI hooks === */
const moodInput = document.getElementById('moodInput');
const analyzeBtn = document.getElementById('analyzeBtn');
const resultArea = document.getElementById('resultArea');
const resultSummary = document.getElementById('resultSummary');
const copingTools = document.getElementById('copingTools');
const saveBtn = document.getElementById('saveBtn');
const tryAnotherBtn = document.getElementById('tryAnotherBtn');
const startBtn = document.getElementById('startBtn');
const voiceBtn = document.getElementById('voiceBtn');
const logList = document.getElementById('logList');
const clearDiaryBtn = document.getElementById('clearDiary');
const exportBtn = document.getElementById('exportBtn');

let lastAnalysis = null;

/* Suggestions */
const suggestions = {
  breathing: { title: "2-minute guided breathing", text: "Try box breathing: 4s inhale — 4s hold — 4s exhale — 4s hold. Repeat 6–8 times." },
  journal: { title: "Journaling prompt", text: "Write for 6 minutes about: 'What is one small thing you can control right now?'" },
  affirmation: { title: "Affirmation", text: "Say: 'I am allowed to take things one step at a time.' Repeat 3 times." },
  cbt: { title: "CBT-style reflection", text: "Challenge one negative thought: What's the evidence for it? Is there an alternative interpretation?" },
  music: { title: "Soothing music", text: "Play calming instrumental music (piano/ambient) for 5–10 minutes." },
  professional: { title: "Consider professional support", text: "If these feelings keep impacting daily life, consider speaking to a counselor or helpline in your area." }
};

function escapeHtml(s){ return (s+'').replace(/[&<>"']/g, function(m){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m] }); }

function buildSuggestions(an){
  copingTools.innerHTML = '';
  const elems = [suggestions.breathing, suggestions.journal];
  if(an.label === 'positive') elems.push(suggestions.affirmation);
  else if(an.label === 'mixed') { elems.push(suggestions.cbt); elems.push(suggestions.music); }
  else if(an.label === 'negative') { elems.push(suggestions.cbt); elems.push(suggestions.music); elems.push(suggestions.affirmation); }
  if(an.severity >= 1) elems.push(suggestions.professional);

  for(const s of elems){
    const d = document.createElement('div');
    d.className = 'suggestion';
    d.innerHTML = `<strong>${escapeHtml(s.title)}</strong><div class="muted small" style="margin-top:6px">${escapeHtml(s.text)}</div>`;
    copingTools.appendChild(d);
  }
}

function showResult(an){
  lastAnalysis = an;
  resultArea.style.display = 'block';
  let moodLabel = an.label;
  let color = '#64748b';
  if(an.label === 'positive') color = 'var(--success)';
  else if(an.label === 'negative') color = 'var(--danger)';
  else if(an.label === 'mixed') color = '#f59e0b';

  let severityNote = '';
  if(an.severity === 2) severityNote = `<div style="margin-top:8px;padding:8px;border-radius:8px;background:#fff6f6;border:1px solid rgba(239,68,68,0.08)"><strong style="color:var(--danger)">Emergency detected</strong> — contact a helpline or local emergency services immediately.</div>`;
  else if(an.severity === 1) severityNote = `<div style="margin-top:8px;padding:8px;border-radius:8px;background:#fffaf0;border:1px solid rgba(245,158,11,0.08)"><strong style="color:#b45309">High distress</strong> — consider reaching out to a trusted person or professional.</div>`;

  resultSummary.innerHTML = `<div><strong style="color:${color};text-transform:capitalize">${escapeHtml(moodLabel)}</strong> · score: ${escapeHtml(String(an.score))}</div>
    <div class="muted small" style="margin-top:6px">Detected positive words: ${an.posCount || 0}, negative words: ${an.negCount || 0}</div>
    ${severityNote}`;

  buildSuggestions(an);
}

/* Diary storage */
const STORAGE_KEY = 'synapse_diary_v2';

function loadDiary(){ try{ return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }catch(e){ return []; } }
function saveDiary(arr){ localStorage.setItem(STORAGE_KEY, JSON.stringify(arr)); }

function addEntry(text, analysis){
  const diary = loadDiary();
  const entry = { id: Date.now(), date: new Date().toISOString(), text, analysis };
  diary.unshift(entry);
  saveDiary(diary);
  renderDiary();
  updateChart();
}

function clearDiary(){
  if(confirm('Clear all diary entries? This cannot be undone.')) {
    localStorage.removeItem(STORAGE_KEY);
    renderDiary();
    updateChart();
  }
}

function exportDiary(){
  const data = loadDiary();
  const blob = new Blob([JSON.stringify(data, null, 2)], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'synapse_diary.json'; document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}

/* Render diary list */
function renderDiary(){
  const diary = loadDiary();
  logList.innerHTML = '';
  if(diary.length === 0){ logList.innerHTML = '<div class="muted">No entries yet — try a check-in.</div>'; return; }
  for(const e of diary){
    const it = document.createElement('div');
    it.className = 'log-item';
    const d = new Date(e.date);
    const label = document.createElement('div');
    label.innerHTML = `<div style="font-size:13px" class="label">${escapeHtml(e.analysis.label)} <span class="muted" style="font-weight:600">· ${escapeHtml(String(e.analysis.score))}</span></div>
                       <div class="muted small">${d.toLocaleString()}</div>
                       <div style="margin-top:6px" class="muted small">${escapeHtml(e.text.length>120?e.text.slice(0,120)+'…':e.text)}</div>`;
    const actions = document.createElement('div');
    actions.style.textAlign = 'right';
    actions.innerHTML = `<div class="muted small">${escapeHtml(e.analysis.severity===2?'Emergency':'')}</div>
                         <div style="margin-top:8px"><button class="chip" data-id="${e.id}">View</button> <button class="chip" data-delete="${e.id}">Delete</button></div>`;
    it.appendChild(label); it.appendChild(actions); logList.appendChild(it);

    actions.querySelector('[data-id]')?.addEventListener('click', ()=> alert('Entry: '+e.text + '\\n\\nAnalysis: ' + JSON.stringify(e.analysis)));
    actions.querySelector('[data-delete]')?.addEventListener('click', ()=>{
      if(confirm('Delete this entry?')){
        const arr = loadDiary().filter(x => x.id !== e.id); saveDiary(arr); renderDiary(); updateChart();
      }
    });
  }
}

/* Chart.js integration */
let chart = null;
function createChart(){
  const ctx = document.getElementById('moodChart').getContext('2d');
  chart = new Chart(ctx, {
    type: 'line',
    data: { labels: [], datasets: [{ label: 'Mood score', data: [], fill: true, tension:0.3, borderWidth:2 }]},
    options: {
      responsive: true,
      scales: {
        y: { suggestedMin: -5, suggestedMax: 5, ticks: { stepSize: 1 } }
      },
      plugins: { legend: { display: false } }
    }
  });
  updateChart();
}

function updateChart(){
  const diary = loadDiary().slice().reverse(); // chrono
  if(!chart) return;
  chart.data.labels = diary.map(d => new Date(d.date).toLocaleDateString());
  chart.data.datasets[0].data = diary.map(d => d.analysis.score ?? 0);
  chart.update();
}

/* Voice input */
let recognition = null;
if('webkitSpeechRecognition' in window || 'SpeechRecognition' in window){
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new Rec();
  recognition.lang = 'en-US';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  recognition.addEventListener('result', (ev)=>{
    const text = Array.from(ev.results).map(r=>r[0].transcript).join(' ');
    moodInput.value = moodInput.value ? moodInput.value + ' ' + text : text;
  });
  recognition.addEventListener('end', ()=> voiceBtn.classList.remove('active'));
}

voiceBtn.addEventListener('click', ()=>{
  if(!recognition){ alert('Voice input not supported in this browser. Use Chrome or Edge for best results.'); return; }
  try{ recognition.start(); voiceBtn.classList.add('active'); voiceBtn.textContent = '🎙️ Listening...'; recognition.onend = ()=> { voiceBtn.textContent = '🎤 Voice'; voiceBtn.classList.remove('active'); }; }catch(e){ alert('Could not start voice recognition: ' + e.message); }
});

/* Event handlers */
analyzeBtn.addEventListener('click', ()=>{
  const text = moodInput.value.trim();
  if(!text){ alert('Please type how you feel (or use the voice input).'); moodInput.focus(); return;}
  const analysis = analyzeText(text);
  showResult(analysis);
});

tryAnotherBtn.addEventListener('click', ()=>{ moodInput.value=''; resultArea.style.display='none'; lastAnalysis=null; moodInput.focus(); });
saveBtn.addEventListener('click', ()=>{ if(!lastAnalysis) return alert('Analyze your mood first.'); addEntry(moodInput.value.trim(), lastAnalysis); alert('Saved to diary.'); moodInput.value=''; resultArea.style.display='none'; });
startBtn.addEventListener('click', ()=> { document.getElementById('moodInput').focus(); window.scrollTo({top:0,behavior:'smooth'}); });
document.getElementById('medBtn').addEventListener('click', ()=> alert(suggestions.breathing.text));
document.getElementById('journalBtn').addEventListener('click', ()=> alert(suggestions.journal.text));
document.getElementById('affirmBtn').addEventListener('click', ()=> alert(suggestions.affirmation.text));
clearDiaryBtn.addEventListener('click', clearDiary);
exportBtn.addEventListener('click', exportDiary);

/* Keyboard shortcut Ctrl/Cmd+Enter to analyze */
moodInput.addEventListener('keydown', (e)=>{ if((e.ctrlKey||e.metaKey) && e.key === 'Enter'){ analyzeBtn.click(); } });

/* Init on load */
renderDiary();
createChart();

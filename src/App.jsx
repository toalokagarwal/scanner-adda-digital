import { useState, useMemo, useCallback } from "react";
import { PAPER, CHAPTERS, MARKS_GRID, CATEGORIES as CATS_RAW, IMP_CONFIG as IMP, QUESTIONS as QS, ATTEMPTS } from "./data/scanner-data.js";

const CATS = CATS_RAW;
const EXAM_DATE = PAPER.examDate;

// ─── HELPER FUNCTIONS ───
const daysToExam = () => {
  const now = new Date();
  const diff = EXAM_DATE - now;
  return Math.max(0, Math.ceil(diff / (1000*60*60*24)));
};

const getStudyPlan = (completed) => {
  // Smart recommendation: prioritize A-rated incomplete chapters
  const priority = CHAPTERS
    .map(ch => {
      const chQ = QS.filter(q => q.ch === ch.id);
      const done = chQ.filter(q => completed.includes(q.id)).length;
      const remaining = chQ.length - done;
      const impScore = ch.imp === 'A' ? 4 : ch.imp === 'B' ? 3 : ch.imp === 'C' ? 2 : 1;
      return { ...ch, remaining, done, total: chQ.length, score: remaining * impScore * ch.avg };
    })
    .filter(c => c.remaining > 0)
    .sort((a, b) => b.score - a.score);
  return priority.slice(0, 3);
};

// ═══════════════════════════════════════════════════════════════
// MAIN APP
// ═══════════════════════════════════════════════════════════════
export default function ScannerApp() {
  const [tab, setTab] = useState("home");
  const [activeChapter, setActiveChapter] = useState(null);
  const [activeQ, setActiveQ] = useState(null);
  const [bookmarks, setBookmarks] = useState([]);
  const [completed, setCompleted] = useState([]);
  const [showHint, setShowHint] = useState(null);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ ch:"", att:"", cat:"" });
  const [confetti, setConfetti] = useState(false);
  const [streak, setStreak] = useState(3); // simulated

  const toggleBM = id => setBookmarks(p => p.includes(id) ? p.filter(x=>x!==id) : [...p,id]);
  const markDone = id => {
    if (completed.includes(id)) { setCompleted(p => p.filter(x=>x!==id)); return; }
    setCompleted(p => [...p, id]);
    // Celebrate!
    setConfetti(true);
    setTimeout(() => setConfetti(false), 1200);
  };

  const filtered = useMemo(() => {
    let q = QS;
    if (tab === "saved") q = q.filter(x => bookmarks.includes(x.id));
    if (activeChapter) q = q.filter(x => x.ch === activeChapter.id);
    if (filters.ch) q = q.filter(x => x.ch === Number(filters.ch));
    if (filters.att) q = q.filter(x => x.att === filters.att);
    if (filters.cat) q = q.filter(x => x.cat === filters.cat);
    if (search) { const s = search.toLowerCase(); q = q.filter(x => x.q.toLowerCase().includes(s) || x.topic.toLowerCase().includes(s)); }
    return q;
  }, [tab, activeChapter, filters, search, bookmarks]);

  const days = daysToExam();
  const studyPlan = getStudyPlan(completed);
  const totalDone = completed.length;
  const totalQ = QS.length;
  const pct = Math.round((totalDone/totalQ)*100);

  // ─── RENDER: HOME (Student Dashboard) ───
  const renderHome = () => (
    <div>
      {/* Greeting + Countdown */}
      <div style={css.heroCard}>
        <div style={css.heroLeft}>
          <p style={css.heroGreet}>Good {new Date().getHours()<12?'morning':new Date().getHours()<17?'afternoon':'evening'} ☕</p>
          <h1 style={css.heroTitle}>CMA Inter — Paper 5</h1>
          <p style={css.heroSub}>Business Laws &amp; Ethics</p>
          <div style={css.heroMeta}>
            <span style={css.heroBadge}>🔥 {streak}-day streak</span>
            <span style={css.heroBadge}>✅ {totalDone} done today</span>
          </div>
        </div>
        <div style={css.heroRight}>
          <div style={css.countdown}>
            <div style={css.countNum}>{days}</div>
            <div style={css.countLabel}>days to exam</div>
            <div style={css.countDate}>Jun 14, 2026</div>
          </div>
        </div>
      </div>

      {/* Progress Ring + Stats */}
      <div style={css.statsRow}>
        <div style={css.ringCard}>
          <div style={css.ring}>
            <svg viewBox="0 0 120 120" width="110" height="110">
              <circle cx="60" cy="60" r="52" fill="none" stroke="#f0efeb" strokeWidth="10"/>
              <circle cx="60" cy="60" r="52" fill="none" stroke="url(#grad)" strokeWidth="10" strokeLinecap="round"
                strokeDasharray={`${pct*3.27} ${327-pct*3.27}`} strokeDashoffset="82" style={{transition:'stroke-dasharray 0.8s ease'}}/>
              <defs><linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#e94560"/><stop offset="100%" stopColor="#f5a623"/></linearGradient></defs>
            </svg>
            <div style={css.ringText}>
              <span style={css.ringPct}>{pct}%</span>
              <span style={css.ringLabel}>complete</span>
            </div>
          </div>
          <div style={css.ringStats}>
            <div><span style={css.ringStat}>{totalDone}</span><span style={css.ringStatL}> of {totalQ} questions</span></div>
            <div style={css.ringBar}><div style={{...css.ringBarFill, width:`${pct}%`}}/></div>
          </div>
        </div>
        <div style={css.quickStats}>
          <div style={css.qStat}>
            <span style={{...css.qStatIcon, background:'#fff0f3'}}>📖</span>
            <div><span style={css.qStatNum}>{CHAPTERS.filter(c=>c.imp==='A').length}</span><span style={css.qStatLabel}>Must-Do Chapters</span></div>
          </div>
          <div style={css.qStat}>
            <span style={{...css.qStatIcon, background:'#ecfeff'}}>🔖</span>
            <div><span style={css.qStatNum}>{bookmarks.length}</span><span style={css.qStatLabel}>Saved for Revision</span></div>
          </div>
          <div style={css.qStat}>
            <span style={{...css.qStatIcon, background:'#fffbeb'}}>⚡</span>
            <div><span style={css.qStatNum}>{QS.filter(q=>q.cat==='CBQ').length}</span><span style={css.qStatLabel}>Case-Based Questions</span></div>
          </div>
        </div>
      </div>

      {/* What to Study Today */}
      {studyPlan.length > 0 && (
        <div style={css.todaySection}>
          <div style={css.todayHeader}>
            <h2 style={css.secTitle}>📋 Recommended for Today</h2>
            <p style={css.secDesc}>Based on exam weightage and your progress</p>
          </div>
          <div style={css.todayCards}>
            {studyPlan.map((ch, i) => (
              <div key={ch.id} style={{...css.todayCard, animationDelay:`${i*0.1}s`}} onClick={() => { setActiveChapter(ch); setTab("practice"); }}>
                <div style={css.todayCardTop}>
                  <span style={{...css.impDot, background: IMP[ch.imp].color}}>{ch.imp}</span>
                  <span style={css.todayPriority}>{i===0?'🔴 Start here':i===1?'🟡 Then this':'🟢 If time'}</span>
                </div>
                <h3 style={css.todayName}>{ch.name}</h3>
                <div style={css.todayMeta}>
                  <span>{ch.remaining} questions left</span>
                  <span>Avg {ch.avg} marks/exam</span>
                </div>
                <div style={css.todayBar}><div style={{...css.todayBarFill, width:`${ch.total>0?Math.round((ch.done/ch.total)*100):0}%`}}/></div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Chapter Grid — Priority Sorted */}
      <div style={{marginTop:32}}>
        <h2 style={css.secTitle}>📚 All Chapters</h2>
        <p style={css.secDesc}>Sorted by exam importance — focus on {IMP.A.label} chapters first</p>
        <div style={css.chGrid}>
          {[...CHAPTERS].sort((a,b) => {
            const order = {A:0,B:1,C:2,D:3};
            return order[a.imp] - order[b.imp] || b.avg - a.avg;
          }).map((ch, i) => {
            const chQ = QS.filter(q => q.ch === ch.id);
            const chDone = chQ.filter(q => completed.includes(q.id)).length;
            const chPct = chQ.length > 0 ? Math.round((chDone/chQ.length)*100) : 0;
            return (
              <div key={ch.id} style={{...css.chCard, animationDelay:`${i*0.03}s`}} onClick={() => { setActiveChapter(ch); setTab("practice"); }}>
                <div style={css.chCardHeader}>
                  <span style={{...css.impPill, background:IMP[ch.imp].bg, color:IMP[ch.imp].color}}>{IMP[ch.imp].label}</span>
                  <span style={css.chSec}>§{ch.sec}</span>
                </div>
                <h3 style={css.chTitle}>{ch.name}</h3>
                <div style={css.chMetaRow}>
                  {ch.wt && <span style={css.chWt}>{ch.wt}</span>}
                  <span style={css.chAvg}>{ch.avg} avg</span>
                  <span style={css.chQCount}>{chQ.length}Q</span>
                </div>
                {/* Star ratings inline */}
                <div style={css.starsInline}>
                  {['Freq','Marks','Comp'].map((label, si) => (
                    <span key={label} style={css.starGroup}>
                      <span style={css.starGrpLabel}>{label}</span>
                      {Array.from({length:5},(_,j) => <span key={j} style={{color:j<ch.stars[si]?'#f59e0b':'#e5e7eb',fontSize:11}}>★</span>)}
                    </span>
                  ))}
                </div>
                {/* Progress */}
                <div style={css.chProgressRow}>
                  <div style={css.chBar}><div style={{...css.chBarFill, width:`${chPct}%`, background:chPct===100?'#0f9b8e':chPct>0?'#f59e0b':'#e5e7eb'}}/></div>
                  <span style={css.chPctText}>{chPct}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Heatmap */}
      <div style={{marginTop:36}}>
        <h2 style={css.secTitle}>🔥 Marks Heatmap — Last 10 Attempts</h2>
        <p style={css.secDesc}>Darker = more marks asked. Spot the patterns.</p>
        <div style={css.heatWrap}>
          <div style={{overflowX:'auto'}}>
            <table style={css.heatTable}>
              <thead>
                <tr>
                  <th style={{...css.heatTh, textAlign:'left', minWidth:160}}>Chapter</th>
                  {MARKS_GRID.years.map(y => <th key={y} style={css.heatTh}>{y}</th>)}
                  <th style={{...css.heatTh, background:'#1a1a2e', color:'#fff'}}>Avg</th>
                </tr>
              </thead>
              <tbody>
                {CHAPTERS.slice(0,13).map((ch,ci) => (
                  <tr key={ch.id} style={{cursor:'pointer'}} onClick={() => { setActiveChapter(ch); setTab("practice"); }}>
                    <td style={css.heatName}>
                      <span style={{...css.heatImp, background:IMP[ch.imp].color}}>{ch.imp}</span>
                      {ch.name.length > 25 ? ch.name.slice(0,25)+'…' : ch.name}
                    </td>
                    {MARKS_GRID.data[ci].map((v,vi) => {
                      const maxV = 47;
                      const intensity = v / maxV;
                      const bg = v===0 ? '#fafaf8' : intensity>0.7 ? '#e94560' : intensity>0.35 ? '#fb923c' : intensity>0.1 ? '#fde68a' : '#d5f5f0';
                      const fg = intensity>0.55 ? '#fff' : '#1a1a2e';
                      return <td key={vi} style={{...css.heatCell, background:bg, color:fg, fontWeight:v>15?700:400}}>{v||'–'}</td>;
                    })}
                    <td style={{...css.heatCell, background:'#1a1a2e', color:'#fff', fontWeight:800}}>{ch.avg}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );

  // ─── RENDER: PRACTICE (Chapter / All Questions) ───
  const renderPractice = () => {
    const ch = activeChapter;
    const questions = filtered;
    const byCat = Object.keys(CATS).map(k => ({ key:k, ...CATS[k], qs: questions.filter(q => q.cat === k) })).filter(c => c.qs.length > 0);

    return (
      <div>
        {ch ? (
          <>
            <button style={css.backBtn} onClick={() => { setActiveChapter(null); }}>← All Chapters</button>
            <div style={{...css.chDetailBanner, borderLeft:`5px solid ${IMP[ch.imp].color}`}}>
              <div>
                <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap',marginBottom:6}}>
                  <span style={{...css.impPill, background:IMP[ch.imp].bg, color:IMP[ch.imp].color}}>{IMP[ch.imp].label}</span>
                  <span style={css.chSec}>Section {ch.sec} — {ch.secName}</span>
                  {ch.wt && <span style={{fontSize:12,fontWeight:700,color:'#e94560'}}>Weightage: {ch.wt}</span>}
                </div>
                <h2 style={{fontSize:22,fontWeight:800,margin:0,color:'#1a1a2e'}}>Ch {ch.id}. {ch.name}</h2>
                <div style={{display:'flex',gap:6,marginTop:10,flexWrap:'wrap'}}>
                  {ch.topics.map(t => <span key={t} style={css.topicChip}>{t}</span>)}
                </div>
              </div>
            </div>
          </>
        ) : (
          <h2 style={{...css.secTitle,marginTop:0}}>{tab==='saved'?'🔖 Saved for Revision':'📖 All Questions'}</h2>
        )}

        {/* Filters */}
        <div style={css.filterBar}>
          {!ch && <select style={css.fSel} value={filters.ch} onChange={e=>setFilters(f=>({...f,ch:e.target.value}))}><option value="">All Chapters</option>{CHAPTERS.map(c=><option key={c.id} value={c.id}>Ch {c.id}: {c.name.slice(0,28)}</option>)}</select>}
          <select style={css.fSel} value={filters.att} onChange={e=>setFilters(f=>({...f,att:e.target.value}))}><option value="">All Attempts</option>{["2025 Dec","2025 Jun","2024 Dec","2024 Jun"].map(a=><option key={a} value={a}>{a}</option>)}</select>
          <select style={css.fSel} value={filters.cat} onChange={e=>setFilters(f=>({...f,cat:e.target.value}))}><option value="">All Types</option>{Object.entries(CATS).map(([k,v])=><option key={k} value={k}>{v.icon} {v.name}</option>)}</select>
          <span style={css.fCount}>{questions.length} question{questions.length!==1?'s':''}</span>
        </div>

        {questions.length === 0 && (
          <div style={css.empty}>
            <div style={{fontSize:48,marginBottom:12}}>{tab==='saved'?'🔖':'🔍'}</div>
            <div style={{fontSize:16,fontWeight:700,color:'#1a1a2e'}}>{tab==='saved'?'No saved questions yet':'No questions match'}</div>
            <div style={{fontSize:13,color:'#94a3b8',marginTop:4}}>{tab==='saved'?'Tap the ☆ on any question to save it for revision':'Try changing your filters'}</div>
          </div>
        )}

        {/* Questions grouped by type */}
        {byCat.map(cat => (
          <div key={cat.key} style={{marginBottom:24}}>
            <div style={{...css.catBar, borderLeft:`3px solid ${cat.color}`}}>
              <span style={{fontSize:16}}>{cat.icon}</span>
              <span style={{fontSize:14,fontWeight:700,color:'#1a1a2e'}}>{cat.name}</span>
              <span style={{fontSize:12,color:'#94a3b8',marginLeft:'auto'}}>{cat.qs.length}</span>
            </div>
            {cat.qs.map(q => {
              const isBM = bookmarks.includes(q.id);
              const isDone = completed.includes(q.id);
              const chObj = CHAPTERS.find(c=>c.id===q.ch);
              return (
                <div key={q.id} style={{...css.qCard, borderLeft: isDone ? '3px solid #0f9b8e' : '3px solid transparent'}}>
                  <div style={css.qTop}>
                    <div style={css.qBadges}>
                      <span style={{...css.qBadge, background:cat.color+'18', color:cat.color}}>{cat.icon} {q.cat}</span>
                      <span style={css.qMeta2}>Q.{q.qn}</span>
                      <span style={css.qMeta2}>{q.att}</span>
                      <span style={{...css.qBadge, background:'#1a1a2e', color:'#fff'}}>{q.mk} Marks</span>
                      {!ch && <span style={css.qMeta2}>Ch {q.ch}</span>}
                    </div>
                    <div style={css.qActions}>
                      <button style={{...css.actBtn, color:isBM?'#f59e0b':'#d4d4d8'}} onClick={()=>toggleBM(q.id)} title="Save">
                        {isBM ? '★' : '☆'}
                      </button>
                      <button style={{...css.actBtn, color:isDone?'#0f9b8e':'#d4d4d8', background:isDone?'#ecfdf5':'transparent', borderRadius:8}} onClick={()=>markDone(q.id)} title="Mark done">
                        {isDone ? '✓ Done' : '○'}
                      </button>
                    </div>
                  </div>
                  <p style={{...css.qText, textDecoration:isDone?'line-through':'none', opacity:isDone?0.55:1}}>{q.q}</p>
                  <div style={css.qBottom}>
                    <span style={css.qTopic}>📌 {q.topic}</span>
                    <button style={css.hintBtn} onClick={() => setShowHint(showHint===q.id?null:q.id)}>
                      {showHint===q.id ? '▾ Hide Hint' : '💡 Show Approach'}
                    </button>
                  </div>
                  {showHint === q.id && (
                    <div style={css.hintBox}>
                      <p style={css.hintText}>{q.hint}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    );
  };

  // ─── RENDER: PROGRESS ───
  const renderProgress = () => (
    <div>
      <h2 style={{...css.secTitle,marginTop:0}}>📈 My Progress</h2>
      <div style={css.pGrid}>
        <div style={{...css.pBox, borderTop:'4px solid #0f9b8e'}}><div style={{fontSize:44,fontWeight:800,color:'#0f9b8e'}}>{totalDone}</div><div style={css.pLabel}>Completed</div></div>
        <div style={{...css.pBox, borderTop:'4px solid #f59e0b'}}><div style={{fontSize:44,fontWeight:800,color:'#f59e0b'}}>{bookmarks.length}</div><div style={css.pLabel}>Bookmarked</div></div>
        <div style={{...css.pBox, borderTop:'4px solid #e94560'}}><div style={{fontSize:44,fontWeight:800,color:'#e94560'}}>{pct}%</div><div style={css.pLabel}>Overall</div><div style={{height:6,background:'#f1f5f9',borderRadius:10,marginTop:10,overflow:'hidden'}}><div style={{height:'100%',borderRadius:10,background:'linear-gradient(90deg,#e94560,#f59e0b)',width:`${pct}%`,transition:'width 0.6s'}}/></div></div>
      </div>
      <h3 style={{fontSize:16,fontWeight:700,margin:'28px 0 14px'}}>Chapter-wise</h3>
      {[...CHAPTERS].sort((a,b) => {const o={A:0,B:1,C:2,D:3};return o[a.imp]-o[b.imp];}).map(ch => {
        const chQ = QS.filter(q=>q.ch===ch.id);
        const chD = chQ.filter(q=>completed.includes(q.id)).length;
        const chP = chQ.length>0?Math.round((chD/chQ.length)*100):0;
        return (
          <div key={ch.id} style={css.cpRow}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:6}}>
              <span style={{fontSize:13,fontWeight:700,display:'flex',alignItems:'center',gap:6}}>
                <span style={{...css.heatImp,background:IMP[ch.imp].color}}>{ch.imp}</span>{ch.name.slice(0,35)}{ch.name.length>35?'…':''}
              </span>
              <span style={{fontSize:12,fontWeight:600,color:'#64748b'}}>{chD}/{chQ.length}</span>
            </div>
            <div style={{height:5,background:'#f1f5f9',borderRadius:10,overflow:'hidden'}}>
              <div style={{height:'100%',borderRadius:10,transition:'width 0.4s',width:`${chP}%`,background:chP===100?'#0f9b8e':chP>0?'#f59e0b':'#e5e7eb'}}/>
            </div>
          </div>
        );
      })}
    </div>
  );

  // ═══════════════════════════════════════════════════
  return (
    <div style={css.app}>
      {/* Confetti burst */}
      {confetti && <div style={css.confettiOverlay}>{Array.from({length:20}).map((_,i)=><div key={i} style={{...css.confettiDot, left:`${Math.random()*100}%`, animationDelay:`${Math.random()*0.3}s`, background:['#e94560','#f59e0b','#0f9b8e','#7c3aed','#0891b2'][i%5]}}/>)}</div>}

      {/* Nav */}
      <nav style={css.nav}>
        <div style={css.navInner}>
          <div style={css.navBrand} onClick={() => { setTab("home"); setActiveChapter(null); setFilters({ch:"",att:"",cat:""}); }}>
            <div style={css.logoS}>S</div>
            <span style={css.brandText}>Scanner<span style={{color:'#e94560'}}>Adda</span></span>
          </div>
          <div style={css.navSearchWrap}>
            <span style={css.searchIcon}>🔍</span>
            <input style={css.navInput} placeholder="Search any question or topic…" value={search} onChange={e=>setSearch(e.target.value)} />
          </div>
          <div style={css.navPill}>
            <span style={css.pillNum}>{days}</span>
            <span style={css.pillLabel}>days left</span>
          </div>
        </div>
      </nav>

      {/* Tab Bar */}
      <div style={css.tabBar}>
        <div style={css.tabInner}>
          {[
            {k:"home",icon:"🏠",label:"Home"},
            {k:"practice",icon:"📖",label:"Practice"},
            {k:"saved",icon:"🔖",label:`Saved (${bookmarks.length})`},
            {k:"progress",icon:"📈",label:"Progress"},
          ].map(t => (
            <button key={t.k} style={{...css.tabBtn, ...(tab===t.k?css.tabActive:{})}} onClick={() => { setTab(t.k); if(t.k!=='practice')setActiveChapter(null); setFilters({ch:"",att:"",cat:""}); setShowHint(null); }}>
              <span style={css.tabIcon}>{t.icon}</span>{t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <main style={css.main}>
        {tab === "home" && renderHome()}
        {(tab === "practice" || tab === "saved") && renderPractice()}
        {tab === "progress" && renderProgress()}
      </main>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// CSS
// ═══════════════════════════════════════════════════════════════
const css = {
  app: { fontFamily:"'Nunito Sans','Segoe UI',system-ui,sans-serif", background:"#f6f5f1", minHeight:"100vh", color:"#1e293b", position:"relative" },

  // Confetti
  confettiOverlay: { position:"fixed", top:0, left:0, right:0, bottom:0, zIndex:999, pointerEvents:"none", overflow:"hidden" },
  confettiDot: { position:"absolute", top:"-10px", width:8, height:8, borderRadius:"50%", animation:"confettiFall 1.2s ease-out forwards" },

  // Nav
  nav: { background:"#1e293b", position:"sticky", top:0, zIndex:50, borderBottom:"3px solid #e94560" },
  navInner: { maxWidth:1100, margin:"0 auto", padding:"0 20px", display:"flex", alignItems:"center", height:52, gap:16 },
  navBrand: { display:"flex", alignItems:"center", gap:8, cursor:"pointer", flexShrink:0 },
  logoS: { width:30, height:30, borderRadius:8, background:"linear-gradient(135deg,#e94560,#f59e0b)", color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:900, fontSize:18, fontStyle:"italic" },
  brandText: { fontWeight:800, fontSize:16, color:"#fff", letterSpacing:-0.5 },
  navSearchWrap: { flex:1, maxWidth:400, position:"relative" },
  searchIcon: { position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", fontSize:13, pointerEvents:"none" },
  navInput: { width:"100%", padding:"8px 12px 8px 34px", borderRadius:10, border:"1px solid rgba(255,255,255,0.08)", background:"rgba(255,255,255,0.06)", color:"#fff", fontSize:13, outline:"none", fontFamily:"inherit" },
  navPill: { background:"rgba(233,69,96,0.15)", borderRadius:10, padding:"6px 14px", display:"flex", alignItems:"center", gap:6, flexShrink:0 },
  pillNum: { fontSize:18, fontWeight:800, color:"#e94560" },
  pillLabel: { fontSize:11, color:"rgba(255,255,255,0.5)", fontWeight:600 },

  // Tab bar
  tabBar: { background:"#fff", borderBottom:"1px solid #e8e6e1", position:"sticky", top:52, zIndex:40 },
  tabInner: { maxWidth:1100, margin:"0 auto", padding:"0 20px", display:"flex", gap:2 },
  tabBtn: { padding:"12px 18px", border:"none", background:"transparent", fontSize:13, fontWeight:600, color:"#94a3b8", cursor:"pointer", fontFamily:"inherit", display:"flex", alignItems:"center", gap:6, borderBottom:"2px solid transparent", transition:"all 0.15s" },
  tabActive: { color:"#e94560", borderBottomColor:"#e94560" },
  tabIcon: { fontSize:15 },

  // Main
  main: { maxWidth:1100, margin:"0 auto", padding:"24px 20px 60px" },

  // Hero
  heroCard: { background:"linear-gradient(135deg,#1e293b 0%,#0f172a 100%)", borderRadius:20, padding:"32px 32px", display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:24, flexWrap:"wrap", gap:20 },
  heroLeft: {},
  heroGreet: { fontSize:14, color:"rgba(255,255,255,0.5)", margin:"0 0 4px", fontWeight:500 },
  heroTitle: { fontSize:26, fontWeight:800, color:"#fff", margin:"0 0 2px", lineHeight:1.2 },
  heroSub: { fontSize:15, color:"rgba(255,255,255,0.6)", margin:0, fontWeight:500 },
  heroMeta: { display:"flex", gap:10, marginTop:14 },
  heroBadge: { background:"rgba(255,255,255,0.08)", border:"1px solid rgba(255,255,255,0.06)", padding:"5px 14px", borderRadius:100, fontSize:12, fontWeight:600, color:"rgba(255,255,255,0.7)" },
  heroRight: {},
  countdown: { textAlign:"center" },
  countNum: { fontSize:56, fontWeight:900, color:"#e94560", lineHeight:1, letterSpacing:-2 },
  countLabel: { fontSize:13, color:"rgba(255,255,255,0.5)", fontWeight:600, marginTop:2 },
  countDate: { fontSize:11, color:"rgba(255,255,255,0.3)", marginTop:4 },

  // Stats row
  statsRow: { display:"grid", gridTemplateColumns:"1fr 1fr", gap:16, marginBottom:8 },
  ringCard: { background:"#fff", borderRadius:18, padding:"24px", border:"1px solid #e8e6e1", display:"flex", alignItems:"center", gap:24 },
  ring: { position:"relative", width:110, height:110, flexShrink:0 },
  ringText: { position:"absolute", top:"50%", left:"50%", transform:"translate(-50%,-50%)", textAlign:"center" },
  ringPct: { display:"block", fontSize:26, fontWeight:900, color:"#1e293b" },
  ringLabel: { fontSize:10, color:"#94a3b8", fontWeight:600 },
  ringStats: { flex:1 },
  ringStat: { fontSize:22, fontWeight:800, color:"#1e293b" },
  ringStatL: { fontSize:13, color:"#94a3b8", fontWeight:500 },
  ringBar: { height:6, background:"#f1f5f9", borderRadius:10, marginTop:10, overflow:"hidden" },
  ringBarFill: { height:"100%", borderRadius:10, background:"linear-gradient(90deg,#e94560,#f59e0b)", transition:"width 0.6s" },
  quickStats: { display:"flex", flexDirection:"column", gap:10 },
  qStat: { background:"#fff", borderRadius:14, padding:"14px 18px", border:"1px solid #e8e6e1", display:"flex", alignItems:"center", gap:14 },
  qStatIcon: { width:40, height:40, borderRadius:12, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, flexShrink:0 },
  qStatNum: { fontSize:20, fontWeight:800, color:"#1e293b", marginRight:6 },
  qStatLabel: { fontSize:12, color:"#94a3b8", fontWeight:500 },

  // Today section
  todaySection: { marginTop:28 },
  todayHeader: { marginBottom:14 },
  secTitle: { fontSize:18, fontWeight:800, color:"#1e293b", margin:"0 0 4px" },
  secDesc: { fontSize:13, color:"#94a3b8", margin:0, fontWeight:500 },
  todayCards: { display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:14 },
  todayCard: { background:"#fff", borderRadius:16, padding:"20px", border:"1px solid #e8e6e1", cursor:"pointer", transition:"all 0.2s", animation:"fadeUp 0.4s ease both" },
  todayCardTop: { display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 },
  impDot: { width:22, height:22, borderRadius:6, color:"#fff", display:"inline-flex", alignItems:"center", justifyContent:"center", fontSize:11, fontWeight:800 },
  todayPriority: { fontSize:11, fontWeight:700, color:"#64748b" },
  todayName: { fontSize:15, fontWeight:700, color:"#1e293b", margin:"0 0 10px", lineHeight:1.35 },
  todayMeta: { display:"flex", justifyContent:"space-between", fontSize:12, color:"#94a3b8", marginBottom:10 },
  todayBar: { height:4, background:"#f1f5f9", borderRadius:10, overflow:"hidden" },
  todayBarFill: { height:"100%", borderRadius:10, background:"linear-gradient(90deg,#e94560,#f59e0b)", transition:"width 0.5s" },

  // Chapter grid
  chGrid: { display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))", gap:14, marginTop:14 },
  chCard: { background:"#fff", borderRadius:16, padding:"20px", border:"1px solid #e8e6e1", cursor:"pointer", transition:"all 0.2s", animation:"fadeUp 0.35s ease both" },
  chCardHeader: { display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 },
  impPill: { padding:"3px 12px", borderRadius:100, fontSize:11, fontWeight:700 },
  chSec: { fontSize:11, fontWeight:600, color:"#94a3b8" },
  chTitle: { fontSize:14, fontWeight:700, color:"#1e293b", margin:"0 0 8px", lineHeight:1.35 },
  chMetaRow: { display:"flex", gap:10, fontSize:12, color:"#94a3b8", marginBottom:8, flexWrap:"wrap" },
  chWt: { fontWeight:700, color:"#e94560" },
  chAvg: {},
  chQCount: {},
  starsInline: { display:"flex", gap:12, marginBottom:10 },
  starGroup: { display:"flex", alignItems:"center", gap:2 },
  starGrpLabel: { fontSize:9, fontWeight:700, color:"#cbd5e1", marginRight:3, textTransform:"uppercase", letterSpacing:0.5 },
  chProgressRow: { display:"flex", alignItems:"center", gap:8 },
  chBar: { flex:1, height:4, background:"#f1f5f9", borderRadius:10, overflow:"hidden" },
  chBarFill: { height:"100%", borderRadius:10, transition:"width 0.4s" },
  chPctText: { fontSize:11, fontWeight:700, color:"#64748b", minWidth:30, textAlign:"right" },

  // Heatmap
  heatWrap: { background:"#fff", borderRadius:16, border:"1px solid #e8e6e1", overflow:"hidden", marginTop:14 },
  heatTable: { width:"100%", borderCollapse:"collapse", minWidth:650 },
  heatTh: { padding:"10px 6px", fontSize:10, fontWeight:700, color:"#64748b", textAlign:"center", borderBottom:"2px solid #e8e6e1", background:"#fafaf8", whiteSpace:"nowrap" },
  heatName: { padding:"8px 12px", fontSize:12, fontWeight:600, color:"#374151", borderBottom:"1px solid #f1f5f9", display:"flex", alignItems:"center", gap:6, whiteSpace:"nowrap" },
  heatImp: { display:"inline-flex", alignItems:"center", justifyContent:"center", width:18, height:18, borderRadius:4, color:"#fff", fontSize:10, fontWeight:800, flexShrink:0 },
  heatCell: { padding:"7px 4px", textAlign:"center", fontSize:12, borderBottom:"1px solid #f8f8f6", transition:"all 0.2s" },

  // Practice view
  backBtn: { background:"none", border:"none", color:"#64748b", fontSize:13, fontWeight:600, cursor:"pointer", marginBottom:14, padding:0, fontFamily:"inherit" },
  chDetailBanner: { background:"#fff", borderRadius:16, padding:"24px 28px", border:"1px solid #e8e6e1", marginBottom:20 },
  topicChip: { background:"#f1f5f9", padding:"3px 12px", borderRadius:100, fontSize:11, fontWeight:600, color:"#475569" },

  // Filters
  filterBar: { display:"flex", gap:10, marginBottom:16, flexWrap:"wrap", alignItems:"center" },
  fSel: { padding:"8px 12px", borderRadius:10, border:"1px solid #e8e6e1", fontSize:13, color:"#1e293b", background:"#fff", fontFamily:"inherit", cursor:"pointer" },
  fCount: { fontSize:12, color:"#94a3b8", fontWeight:600, marginLeft:"auto" },

  // Category bar
  catBar: { display:"flex", alignItems:"center", gap:10, padding:"10px 14px", background:"#fafaf8", borderRadius:10, marginBottom:8 },

  // Question card
  qCard: { background:"#fff", border:"1px solid #e8e6e1", borderRadius:14, padding:"18px 20px", marginBottom:8, transition:"all 0.15s" },
  qTop: { display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:10, gap:8 },
  qBadges: { display:"flex", gap:6, flexWrap:"wrap", alignItems:"center" },
  qBadge: { padding:"3px 10px", borderRadius:6, fontSize:11, fontWeight:700 },
  qMeta2: { fontSize:11, color:"#94a3b8" },
  qActions: { display:"flex", gap:6, alignItems:"center", flexShrink:0 },
  actBtn: { background:"none", border:"none", fontSize:18, cursor:"pointer", padding:"2px 6px", fontFamily:"inherit", fontWeight:700, transition:"all 0.15s" },
  qText: { fontSize:14, lineHeight:1.7, color:"#334155", margin:0 },
  qBottom: { display:"flex", justifyContent:"space-between", alignItems:"center", marginTop:12, paddingTop:10, borderTop:"1px solid #f1f5f9" },
  qTopic: { fontSize:12, color:"#94a3b8", fontWeight:500 },
  hintBtn: { background:"#fffbeb", border:"1px solid #fde68a", borderRadius:8, padding:"6px 14px", fontSize:12, fontWeight:700, color:"#92400e", cursor:"pointer", fontFamily:"inherit" },
  hintBox: { background:"#fffbeb", borderRadius:"0 0 10px 10px", padding:"14px 18px", marginTop:8, borderLeft:"3px solid #f59e0b" },
  hintText: { fontSize:13, lineHeight:1.7, color:"#78350f", margin:0 },

  // Empty
  empty: { textAlign:"center", padding:"48px 20px" },

  // Progress
  pGrid: { display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:14, marginTop:16, marginBottom:28 },
  pBox: { background:"#fff", borderRadius:16, padding:"24px", textAlign:"center", border:"1px solid #e8e6e1" },
  pLabel: { fontSize:13, fontWeight:700, color:"#1e293b", marginTop:4 },
  cpRow: { background:"#fff", border:"1px solid #e8e6e1", borderRadius:10, padding:"14px 18px", marginBottom:8 },
};

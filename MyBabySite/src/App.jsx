import { useState, useEffect, useRef } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { CFG } from './config'
import * as pdfjs from 'pdfjs-dist'
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
pdfjs.GlobalWorkerOptions.workerSrc = workerSrc

const G1 = 'linear-gradient(135deg,#fdf2f0,#f3e8f7,#e6f0fa)'
const G2 = 'linear-gradient(160deg,#fff4ec,#f6e9f5,#e8f1fb)'
const uid = () => Math.random().toString(36).slice(2)
const fmt = (d) => new Date(d + 'T00:00').toLocaleDateString('en-US', { dateStyle: 'long' })

function useLocal(k, init) {
  const [v, s] = useState(() => { try { return JSON.parse(localStorage.getItem(k)) ?? init } catch { return init } })
  const set = (x) => { s(x); try { localStorage.setItem(k, JSON.stringify(x)) } catch { alert('Storage full 😢 try smaller photos') } }
  return [v, set]
}

const Bg = ({ img, g }) => (
  <div className="fixed inset-0 -z-10 bg-cover bg-center scale-110 blur-sm" style={{ backgroundImage: img ? `url(${img})` : g }} />
)
const Modal = ({ children, onClose }) => (
  <div className="fixed inset-0 z-50 grid place-items-center bg-black/20 backdrop-blur-sm p-4" onClick={onClose}>
    <div className="glass p-6 max-w-lg w-full max-h-[90vh] overflow-auto" style={{ animation: 'pop .3s' }} onClick={(e) => e.stopPropagation()}>{children}</div>
  </div>
)
const Btn = ({ className = '', ...p }) => (
  <button {...p} className={'px-5 py-2 rounded-full bg-gradient-to-r from-rose-300 to-purple-300 text-white font-medium shadow hover:shadow-lg hover:-translate-y-0.5 hover:from-rose-400 hover:to-purple-400 active:scale-95 transition disabled:opacity-40 disabled:hover:translate-y-0 ' + className} />
)
const In = ({ className = '', ...p }) => (
  <input {...p} className={'w-full px-4 py-2.5 rounded-xl bg-white/50 border border-white/70 outline-none focus:ring-2 ring-rose-200 placeholder:text-stone-400 ' + className} />
)

/* ---------- Landing ---------- */
const PROPS = ['✿', '♡', '✦', '☁️', '🌸', '✧', '🕊️', '🌷']
function Landing({ onOk }) {
  const [pin, setPin] = useState(''), [name, setName] = useState(''), [err, setErr] = useState(null)
  const go = () => {
    if (pin !== CFG.PIN) return setErr(['🥺', 'Wrong password'])
    if (!CFG.USERS[name.trim().toLowerCase()]) return setErr(['🙈', 'Wrong name'])
    onOk(name.trim().toLowerCase())
  }
  return (
    <div className="min-h-screen grid place-items-center p-4 relative overflow-hidden">
      <Bg img={CFG.BG.landing} g={G1} />
      {PROPS.concat(PROPS).map((p, i) => (
        <span key={i} className="absolute text-3xl opacity-50 select-none pointer-events-none"
          style={{ left: `${(i * 37) % 95}%`, top: `${(i * 53) % 90}%`, animation: `float ${5 + (i % 4)}s ease-in-out ${i * 0.4}s infinite` }}>{p}</span>
      ))}
      <div className="glass p-8 w-full max-w-sm text-center relative">
        <p className="serif italic text-xl">for my favorite person</p>
        <h1 className="serif text-5xl my-2">Welcome</h1>
        <div className="space-y-3 mt-6">
          <In placeholder="Enter your name" value={name} onChange={(e) => setName(e.target.value)} />
          <In type="password" inputMode="numeric" maxLength={6} placeholder="• • • • • •" className="text-center tracking-[.6em]"
            value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} onKeyDown={(e) => e.key === 'Enter' && go()} />
          <Btn className="w-full" onClick={go}>Enter 💌</Btn>
        </div>
      </div>
      {err && <Modal onClose={() => setErr(null)}><div className="text-center"><div className="text-7xl mb-2">{err[0]}</div><p className="serif text-3xl">{err[1]}</p><Btn className="mt-4" onClick={() => setErr(null)}>Try again</Btn></div></Modal>}
    </div>
  )
}

/* ---------- Shared form for add/edit ---------- */
function Form({ fields, init, onSave, onClose }) {
  const [f, setF] = useState(init || {})
  return (
    <Modal onClose={onClose}>
      <div className="space-y-3">
        {fields.map(([k, label, type]) => type === 'textarea'
          ? <textarea key={k} rows={7} placeholder={label} value={f[k] || ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-white/50 border border-white/70 outline-none" />
          : <label key={k} className="block text-sm">{label}<In type={type} value={f[k] || ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>)}
        <div className="flex gap-2 justify-end"><Btn onClick={onClose} className="!bg-none !bg-stone-300">Cancel</Btn><Btn onClick={() => { onSave({ ...f, id: f.id || uid() }); onClose() }}>Save</Btn></div>
      </div>
    </Modal>
  )
}
const AdminBar = ({ onEdit, onDel }) => (
  <span className="inline-flex gap-2 text-sm"><button onClick={onEdit} className="hover:scale-125 transition">✏️</button><button onClick={onDel} className="hover:scale-125 transition">🗑️</button></span>
)
const useCrud = (key, init) => {
  const [L, setL] = useLocal(key, init)
  const [ed, setEd] = useState(null)
  const save = (x) => setL(L.some((i) => i.id === x.id) ? L.map((i) => (i.id === x.id ? x : i)) : [...L, x])
  const del = (id) => confirm('Delete this?') && setL(L.filter((i) => i.id !== id))
  return { L, setL, ed, setEd, save, del }
}

/* ---------- Theme song ---------- */
const ytId = (u) => (u || '').match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/)?.[1]
const spId = (u) => (u || '').match(/track\/(\w+)/)?.[1]
function Song({ admin }) {
  const [ly, setLy] = useLocal('lyrics', 'Paste the lyrics of "Puso" here 💗')
  const [ed, setEd] = useState(false)
  const y = ytId(CFG.YT_URL), s = spId(CFG.SPOTIFY_URL)
  return (
    <div className="text-center space-y-5">
      <h2 className="serif text-4xl">Puso — Rob Daniel</h2>
      {y
        ? <iframe title="video" className="w-full max-w-2xl aspect-video rounded-2xl mx-auto shadow-xl" src={`https://www.youtube.com/embed/${y}`} allow="autoplay; encrypted-media; fullscreen" allowFullScreen />
        : <div className="space-y-2"><div className="relative mx-auto w-52 h-52"><div className="cd w-full h-full rounded-full shadow-xl" style={{ background: 'conic-gradient(#fbcfe8,#e9d5ff,#bfdbfe,#fef3c7,#fbcfe8)' }} /><div className="absolute inset-[40%] rounded-full bg-white/80 shadow-inner" /></div><p className="text-sm">Paste the YouTube link in src/config.js (YT_URL)</p></div>}
      {s && <iframe title="spotify" className="w-full max-w-2xl h-20 rounded-2xl mx-auto" src={`https://open.spotify.com/embed/track/${s}`} allow="encrypted-media" loading="lazy" />}
      {ed ? <textarea rows={14} className="w-full p-4 rounded-xl bg-white/60" value={ly} onChange={(e) => setLy(e.target.value)} /> : <pre className="serif text-xl leading-8 whitespace-pre-wrap">{ly}</pre>}
      {admin && <Btn onClick={() => setEd(!ed)}>{ed ? 'Done' : 'Edit lyrics'}</Btn>}
    </div>
  )
}

/* ---------- Pictures ---------- */
const shrink = (f) => new Promise((r) => {
  const i = new Image()
  i.onload = () => { const s = Math.min(1, 700 / i.width), c = document.createElement('canvas'); c.width = i.width * s; c.height = i.height * s; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); r(c.toDataURL('image/jpeg', 0.75)) }
  i.src = URL.createObjectURL(f)
})
function Pics({ admin }) {
  const [L, setL] = useLocal('pics', [])
  const [v, setV] = useState(null)
  const add = async (e) => { const n = []; for (const f of e.target.files) n.push({ id: uid(), src: await shrink(f), cap: f.name.replace(/\.\w+$/, '') }); setL([...n, ...L]) }
  return (
    <div>
      {admin && <label className="inline-block mb-5"><span className="cursor-pointer px-5 py-2 rounded-full bg-gradient-to-r from-rose-300 to-purple-300 text-white hover:shadow-lg transition inline-block">+ Add photos</span><input type="file" accept="image/*" multiple hidden onChange={add} /></label>}
      {!L.length && <p className="serif text-2xl text-center py-10">No photos yet 📷</p>}
      <div className="columns-2 md:columns-3 gap-6">
        {L.map((p, i) => (
          <figure key={p.id} className="relative break-inside-avoid mb-6 bg-white p-3 pb-4 shadow-xl hover:z-10 hover:scale-105 transition" style={{ transform: `rotate(${((i % 5) - 2) * 2}deg)` }}>
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 w-16 h-5 bg-rose-200/70 rotate-3" />
            <img src={p.src} className="w-full cursor-zoom-in" onClick={() => setV(p)} />
            <figcaption className="serif italic text-center mt-2 flex justify-center gap-2">{p.cap}
              {admin && <AdminBar onEdit={() => { const c = prompt('Caption', p.cap); if (c !== null) setL(L.map((x) => (x.id === p.id ? { ...x, cap: c } : x))) }} onDel={() => confirm('Delete?') && setL(L.filter((x) => x.id !== p.id))} />}
            </figcaption>
          </figure>
        ))}
      </div>
      {v && <div className="fixed inset-0 z-50 bg-black/60 grid place-items-center p-4" onClick={() => setV(null)}><img src={v.src} className="max-h-[90vh] rounded-lg" /></div>}
    </div>
  )
}

/* ---------- Letters ---------- */
function Letters({ admin }) {
  const c = useCrud('letters', [{ id: '1', date: '2026-12-17', title: 'My first letter', body: 'Write your letter here...' }])
  const [o, setO] = useState(null), [st, setSt] = useState(0)
  const open = (l) => { setO(l); setSt(0); setTimeout(() => setSt(1), 1000) }
  return (
    <div>
      {admin && <Btn className="mb-5" onClick={() => c.setEd({})}>+ New letter</Btn>}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
        {[...c.L].sort((a, b) => a.date.localeCompare(b.date)).map((l) => (
          <div key={l.id} className="text-center">
            <button onClick={() => open(l)} className="text-6xl hover:scale-125 hover:-rotate-6 transition">💌</button>
            <p className="serif text-lg">{fmt(l.date)}</p><p className="text-sm">{l.title}</p>
            {admin && <AdminBar onEdit={() => c.setEd(l)} onDel={() => c.del(l.id)} />}
          </div>
        ))}
      </div>
      {o && <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm grid place-items-center p-4" onClick={() => setO(null)}>
        {st === 0
          ? <div className="text-9xl" style={{ animation: 'zoomIn 1s ease-in forwards' }}>💌</div>
          : <div className="bg-[#fffaf3] max-w-lg w-full max-h-[85vh] overflow-auto p-8 rounded-lg shadow-2xl" style={{ animation: 'pop .5s' }} onClick={(e) => e.stopPropagation()}>
              <p className="serif italic text-right">{fmt(o.date)}</p><h3 className="serif text-3xl mb-4">{o.title}</h3>
              <p className="serif text-xl leading-8 whitespace-pre-wrap">{o.body}</p></div>}
      </div>}
      {c.ed && <Form init={c.ed} onSave={c.save} onClose={() => c.setEd(null)} fields={[['date', 'Date', 'date'], ['title', 'Title', 'text'], ['body', 'Your letter...', 'textarea']]} />}
    </div>
  )
}

/* ---------- About us ---------- */
const FIELDS = [
  ['name', 'Name', 'text'], ['nickname', 'Nickname', 'text'], ['birthday', 'Birthday', 'text'], ['age', 'Age', 'text'],
  ['location', 'Location', 'text'], ['height', 'Height', 'text'], ['weight', 'Weight', 'text'], ['work', 'Work / School', 'text'],
  ['loveLang', 'Love language', 'text'], ['hobbies', 'Hobbies', 'area'], ['favorites', 'Favorites', 'area'],
  ['hates', 'Hates', 'area'], ['dreams', 'Dreams', 'area'], ['etc', 'Etc.', 'area'],
]
function About({ admin, me }) {
  const [P, setP] = useLocal('profiles', {})
  const [pick, setPick] = useState(CFG.USERS[me]), [ed, setEd] = useState(false), [f, setF] = useState({})
  const names = admin ? Object.keys(CFG.USERS) : [CFG.USERS[me]]
  const w = names.includes(pick) ? pick : names[0]
  const cur = P[w] || {}, show = ed ? f : cur
  const save = () => { setP({ ...P, [w]: f }); setEd(false) }
  const photo = async (e) => { if (e.target.files[0]) setF({ ...f, photo: await shrink(e.target.files[0]) }) }
  return (
    <div className="space-y-5">
      {admin && (
        <div className="flex flex-wrap gap-2">
          {names.map((n) => <Btn key={n} onClick={() => { setPick(n); setEd(false) }} className={'capitalize ' + (w === n ? '' : '!bg-none !bg-white/50 !text-stone-600')}>{n}</Btn>)}
        </div>
      )}
      <div className="grid md:grid-cols-[230px_1fr] gap-8">
        <div className="text-center">
          <div className="relative bg-white p-3 pb-4 shadow-xl -rotate-2 max-w-[230px] mx-auto">
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 w-16 h-5 bg-rose-200/70 rotate-3" />
            {show.photo ? <img src={show.photo} className="w-full aspect-square object-cover" /> : <div className="aspect-square grid place-items-center text-6xl bg-rose-100">🌷</div>}
            <p className="serif italic text-xl capitalize mt-2">{show.nickname || show.name || w}</p>
          </div>
          {ed && <label className="inline-block mt-4 cursor-pointer px-4 py-2 rounded-full bg-white/60 hover:bg-white/90 transition">Change photo<input type="file" accept="image/*" hidden onChange={photo} /></label>}
        </div>
        <div className="space-y-4">
          <h2 className="serif text-4xl capitalize">About {show.name || w}</h2>
          <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-3">
            {FIELDS.map(([k, l, t]) => (
              <div key={k} className={t === 'area' ? 'sm:col-span-2' : ''}>
                <dt className="text-sm text-stone-500">{l}</dt>
                {ed
                  ? t === 'area'
                    ? <textarea rows={2} value={f[k] || ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} className="w-full px-4 py-2 rounded-xl bg-white/50 border border-white/70 outline-none focus:ring-2 ring-rose-200" />
                    : <In value={f[k] || ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
                  : <dd className="serif text-xl whitespace-pre-wrap">{cur[k] || '—'}</dd>}
              </div>
            ))}
          </dl>
          {admin && (ed
            ? <div className="flex gap-2"><Btn onClick={save}>Save</Btn><Btn onClick={() => setEd(false)} className="!bg-none !bg-stone-300">Cancel</Btn></div>
            : <Btn onClick={() => { setF(cur); setEd(true) }}>Edit ✏️</Btn>)}
        </div>
      </div>
    </div>
  )
}

/* ---------- Ganap ---------- */
function Ganap({ admin }) {
  const c = useCrud('ganap', [])
  const today = new Date().toISOString().slice(0, 10)
  const list = [...c.L].sort((a, b) => a.date.localeCompare(b.date))
  const Row = (e) => (
    <div key={e.id} className="glass p-4 flex justify-between items-center gap-3">
      <div><p className="serif text-xl">{e.title}</p><p className="text-sm">{fmt(e.date)}{e.time && ` · ${e.time}`}{e.place && ` · 📍${e.place}`}</p></div>
      {admin && <AdminBar onEdit={() => c.setEd(e)} onDel={() => c.del(e.id)} />}
    </div>
  )
  return (
    <div className="space-y-4">
      {admin && <Btn onClick={() => c.setEd({})}>+ New plan</Btn>}
      <h3 className="serif text-3xl">Upcoming ✨</h3>
      {list.filter((e) => e.date >= today).map(Row)}
      {!list.some((e) => e.date >= today) && <p>Nothing planned yet 🌙</p>}
      <h3 className="serif text-3xl pt-4">Past memories</h3>
      {list.filter((e) => e.date < today).reverse().map(Row)}
      {c.ed && <Form init={c.ed} onSave={c.save} onClose={() => c.setEd(null)} fields={[['title', 'What are we doing?', 'text'], ['date', 'Date', 'date'], ['time', 'Time', 'time'], ['place', 'Where?', 'text']]} />}
    </div>
  )
}

/* ---------- Rose bouquet ---------- */
const ROSES = [[200, 115, 1.2], [143, 158, 1.15], [257, 158, 1.15], [200, 188, 1.2], [112, 212, 1.05], [288, 212, 1.05], [158, 232, 1.1], [242, 232, 1.1]]
const LEAVES = [[150, 118, -150, 1.1], [250, 118, -30, 1.1], [108, 172, 170, 1.15], [292, 172, 10, 1.15], [100, 232, 145, 1.1], [300, 232, 35, 1.1], [200, 72, -90, .9]]
function Rose({ x, y, s, d, rot }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <g style={{ animation: `bloom 1s ${d}s both` }}>
        <circle r="32" fill="#7a0a20" />
        {[0, 60, 120, 180, 240, 300].map((a) => <ellipse key={a} cy="-16" rx="17" ry="20" transform={`rotate(${a})`} fill="url(#pt)" stroke="#6a0819" strokeWidth=".8" />)}
        {[36, 108, 180, 252, 324].map((a) => <ellipse key={a} cy="-11" rx="13" ry="15" transform={`rotate(${a})`} fill="url(#pt)" stroke="#6a0819" strokeWidth=".8" />)}
        {[0, 120, 240].map((a) => <ellipse key={a} cy="-6" rx="9" ry="11" transform={`rotate(${a})`} fill="url(#pt2)" stroke="#6a0819" strokeWidth=".7" />)}
        <path d="M0 0 C3 -4 7 -1 5 3 C3 7 -4 6 -5 1 C-6 -5 2 -9 8 -5" fill="none" stroke="#5a0516" strokeWidth="1.6" strokeLinecap="round" />
        <ellipse cx="-9" cy="-18" rx="5" ry="2.5" fill="#fff" opacity=".18" transform="rotate(-30 -9 -18)" />
      </g>
    </g>
  )
}
function Bloom({ onClose }) {
  const [msg, setMsg] = useState(false)
  useEffect(() => { const t = setTimeout(() => setMsg(true), 4200); return () => clearTimeout(t) }, [])
  return (
    <div className="fixed inset-0 z-50 bg-white/50 backdrop-blur-md flex flex-col items-center justify-center gap-4 p-4" onClick={onClose}>
      <svg viewBox="0 0 400 520" className="w-[min(85vw,360px)] max-h-[62vh] drop-shadow-xl overflow-visible">
        <defs>
          <radialGradient id="pt" cx="50%" cy="65%" r="75%"><stop offset="0" stopColor="#e8465c" /><stop offset=".6" stopColor="#c01a38" /><stop offset="1" stopColor="#8f0d25" /></radialGradient>
          <radialGradient id="pt2" cx="50%" cy="55%" r="70%"><stop offset="0" stopColor="#f06a7c" /><stop offset="1" stopColor="#c01a38" /></radialGradient>
          <linearGradient id="lf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6fae6a" /><stop offset="1" stopColor="#2f6b3a" /></linearGradient>
          <linearGradient id="pp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff6f1" /><stop offset="1" stopColor="#f6d3dc" /></linearGradient>
        </defs>
        {LEAVES.map(([x, y, r, s], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
            <g style={{ animation: `bloom .8s ${0.5 + i * 0.1}s both` }}>
              <path d="M0 0 C10 -14 32 -16 46 0 C32 14 10 14 0 0 Z" fill="url(#lf)" stroke="#265c31" strokeWidth=".8" />
              <path d="M2 0 L42 0" stroke="#bfe3b8" strokeWidth=".8" opacity=".7" />
            </g>
          </g>
        ))}
        {ROSES.map(([x, y], i) => (
          <path key={i} pathLength="1" d={`M${200 + (x - 200) * 0.12} 415 Q${200 + (x - 200) * 0.5} ${(415 + y) / 2 + 30} ${x} ${y + 8}`}
            fill="none" stroke="#3f7d43" strokeWidth="5" strokeLinecap="round" style={{ strokeDasharray: 1, animation: `draw 1.1s ${i * 0.08}s both` }} />
        ))}
        <g style={{ animation: 'pop .8s .9s both', transformOrigin: '200px 400px' }}>
          <path d="M98 262 Q200 318 302 262 L238 484 Q200 498 162 484 Z" fill="url(#pp)" stroke="#e5b0bd" strokeWidth="1.5" />
          <path d="M200 308 L200 492 M145 285 L180 490 M255 285 L220 490" stroke="#e5b0bd" strokeWidth="1" opacity=".6" fill="none" />
        </g>
        {ROSES.map(([x, y, s], i) => <Rose key={i} x={x} y={y} s={s} rot={((i * 47) % 40) - 20} d={1.2 + i * 0.3} />)}
        <g style={{ animation: 'pop .6s 3.6s both', transformOrigin: '200px 385px' }}>
          <path d="M138 372 Q200 392 262 372 L258 391 Q200 411 142 391 Z" fill="#e8607f" />
          <path d="M200 384 C160 350 138 396 170 402 C186 404 196 394 200 384 Z" fill="#f0809a" stroke="#c9435f" strokeWidth="1" />
          <path d="M200 384 C240 350 262 396 230 402 C214 404 204 394 200 384 Z" fill="#f0809a" stroke="#c9435f" strokeWidth="1" />
          <path d="M197 392 L176 452 L193 444 L199 458 Z M203 392 L224 452 L207 444 L201 458 Z" fill="#e8607f" stroke="#c9435f" strokeWidth="1" />
          <circle cx="200" cy="385" r="7" fill="#d6456a" />
        </g>
      </svg>
      {msg && (
        <div className="glass px-8 py-5 text-center" style={{ animation: 'pop .5s' }} onClick={(e) => e.stopPropagation()}>
          <p className="serif text-3xl">I love you so much, my baby</p>
          <Btn className="mt-3" onClick={onClose}>Close</Btn>
        </div>
      )}
    </div>
  )
}

/* ---------- Admin PIN ---------- */
function AdminPin({ onOk, onClose }) {
  const [v, setV] = useState(''), [bad, setBad] = useState(false)
  const go = () => (v === CFG.ADMIN_PIN ? (onOk(), onClose()) : (setBad(true), setV('')))
  return (
    <Modal onClose={onClose}>
      <div className="text-center space-y-3">
        <div className="text-5xl">{bad ? '🙅' : '🔐'}</div>
        <h3 className="serif text-3xl">Admin verification</h3>
        <In type="password" inputMode="numeric" maxLength={4} autoFocus placeholder="4-digit PIN" className="text-center tracking-[.6em]"
          value={v} onChange={(e) => { setBad(false); setV(e.target.value.replace(/\D/g, '')) }} onKeyDown={(e) => e.key === 'Enter' && go()} />
        {bad && <p className="text-sm text-rose-500">Wrong PIN, try again</p>}
        <Btn onClick={go} className="w-full">Verify</Btn>
      </div>
    </Modal>
  )
}

/* ---------- Main ---------- */
const TABS = [['Theme Song', Song], ['Pictures', Pics], ['Letters', Letters], ['About Us', About], ['Ganap', Ganap]]
const nextMonthsary = () => {
  const n = new Date(); let d = new Date(...CFG.FIRST_MONTH)
  while (d < n) d = new Date(d.getFullYear(), d.getMonth() + 1, CFG.FIRST_MONTH[2])
  return d
}
function Main({ user, out }) {
  const me = user.toLowerCase()
  const canAdmin = me === CFG.ADMIN
  const [admin, setAdmin] = useState(false), [pinM, setPinM] = useState(false), [bloom, setBloom] = useState(false)
  const [ok, setOk] = useLocal('unlocked', false)
  const [key, setKey] = useState(''), [tab, setTab] = useState(null), [msg, setMsg] = useState(false), [qr, setQr] = useState(false)
  const [now, setNow] = useState(new Date())
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t) }, [])
  const diff = Math.max(0, nextMonthsary() - now), p = (n) => String(n).padStart(2, '0')
  const cd = `${Math.floor(diff / 864e5)}d ${p(Math.floor(diff / 36e5) % 24)}h ${p(Math.floor(diff / 6e4) % 60)}m ${p(Math.floor(diff / 1e3) % 60)}s`
  const unlock = () => (key.trim().toLowerCase() === CFG.USERS[me] ? setOk(true) : setMsg(true))
  const Page = tab !== null && TABS[tab][1]
  return (
    <div className="min-h-screen p-4 md:p-8 max-w-6xl mx-auto">
      <Bg img={CFG.BG.main} g={G2} />
      <header className="glass p-5 flex flex-wrap justify-between gap-4 items-center mb-5">
        <div><h1 className="serif text-3xl md:text-4xl">Hello Baby, this is for you</h1><p className="serif italic text-lg">December 16, 2026</p></div>
        <div className="text-right text-sm">
          <p className="font-semibold">{now.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'medium' })}</p>
          <p>💗 Next monthsary in <b>{cd}</b></p>
          <p className="mt-1 space-x-2">{canAdmin && ok && <button onClick={() => (admin ? setAdmin(false) : setPinM(true))} className="underline">{admin ? 'Exit admin' : 'Admin mode'}</button>}{admin && <button onClick={() => setQr(true)} className="underline">Share QR</button>}<button onClick={out} className="underline">Log out</button></p>
        </div>
      </header>
      <nav className="flex flex-wrap gap-2 mb-5">
        <Btn onClick={() => setTab(null)} className={tab === null ? '' : '!bg-none !bg-white/50 !text-stone-600'}>Home</Btn>
        {TABS.map(([n], i) => <Btn key={n} disabled={!ok} onClick={() => setTab(i)} className={tab === i ? '' : '!bg-none !bg-white/50 !text-stone-600'}>{ok ? n : `🔒 ${n}`}</Btn>)}
      </nav>
      {Page ? <section className="glass p-5 md:p-8"><Page admin={admin} me={me} /></section> : (
        <section className="glass grid md:grid-cols-2 overflow-hidden min-h-[60vh]">
          <div className="p-6 md:p-10 flex flex-col justify-center gap-4">
            <h2 className="serif text-4xl capitalize">Welcome, {user} 🌷</h2>
            <p className="serif text-xl leading-8">Write your welcome letter here. Every little thing in this space was made with you in mind, so take your time and look around.</p>
            <Btn className="self-start" onClick={() => setBloom(true)}>Open Me</Btn>
            {!ok && <div className="glass p-4 space-y-3 !rounded-2xl"><p className="text-sm">Enter your bf&apos;s name to unlock everything</p>
              <In placeholder="His name" value={key} onChange={(e) => setKey(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && unlock()} />
              <Btn onClick={unlock} className="w-full">Unlock 💌</Btn></div>}
          </div>
          <div className="min-h-64 bg-cover bg-center grid place-items-center text-8xl" style={{ backgroundImage: CFG.MAIN_PIC ? `url(${CFG.MAIN_PIC})` : 'linear-gradient(135deg,#fbcfe8,#e9d5ff)' }}>{!CFG.MAIN_PIC && '🌷'}</div>
        </section>
      )}
      {bloom && <Bloom onClose={() => setBloom(false)} />}
      {pinM && <AdminPin onOk={() => setAdmin(true)} onClose={() => setPinM(false)} />}
      {msg && <Modal onClose={() => setMsg(false)}><div className="text-center"><div className="text-7xl">🥺</div><p className="serif text-3xl">Wrong name</p><Btn className="mt-4" onClick={() => setMsg(false)}>Try again</Btn></div></Modal>}
      {qr && <Modal onClose={() => setQr(false)}><div className="text-center space-y-3"><h3 className="serif text-3xl">Scan to open</h3><div className="bg-white p-4 inline-block rounded-xl"><QRCodeSVG value={location.origin} size={220} /></div><p className="text-sm break-all">{location.origin}</p><p className="text-xs">Use your deployed link (not localhost) so others can scan it.</p></div></Modal>}
    </div>
  )
}

export default function App() {
  const [user, setUser] = useLocal('user', null)
  return user && CFG.USERS[user.toLowerCase()] ? <Main user={user} out={() => setUser(null)} /> : <Landing onOk={setUser} />
}
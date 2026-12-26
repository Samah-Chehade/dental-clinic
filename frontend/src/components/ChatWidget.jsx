import { useEffect, useRef, useState } from 'react'
import { Send, X } from 'lucide-react'
import { useStore } from '../store'
import { ToothIcon } from './ui'

const CHIPS = ['Working hours', 'Where are you?', 'How do I book?', 'Can I cancel?', 'How do I pay?', 'Do you treat children?']

// find the closest FAQ by shared words
function findAnswer(text, faqs) {
  const words = text.toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/).filter((w) => w.length > 2)
  const synonyms = { hours: ['hours', 'open', 'time', 'working'], where: ['where', 'location', 'address', 'located'], book: ['book', 'booking', 'appointment'], cancel: ['cancel', 'delete'], pay: ['pay', 'payment', 'price', 'cost'], children: ['children', 'kids', 'child'] }
  let best = null, bestScore = 0
  for (const f of faqs.filter((q) => q.visible)) {
    const q = f.question.toLowerCase()
    let score = 0
    for (const w of words) {
      if (q.includes(w)) score += 2
      for (const group of Object.values(synonyms)) if (group.includes(w) && group.some((g) => q.includes(g))) score += 1
    }
    if (score > bestScore) { best = f; bestScore = score }
  }
  return best
}

export default function ChatWidget() {
  const { user, faqs } = useStore()
  const first = user ? user.name.split(' ')[0] : 'there' // visitors who are not logged in see "Hi there"
  const [open, setOpen] = useState(false)
  const [hint, setHint] = useState(true)
  const [text, setText] = useState('')
  const [msgs, setMsgs] = useState([{ from: 'bot', text: `Hi ${first} 👋 How can I help you?` }])
  const body = useRef(null)
  useEffect(() => { body.current && (body.current.scrollTop = body.current.scrollHeight) }, [msgs, open])
  // the home page button "Have a question? Chat with us" opens the chat
  useEffect(() => {
    const openChat = () => { setOpen(true); setHint(false) }
    window.addEventListener('open-chat', openChat)
    return () => window.removeEventListener('open-chat', openChat)
  }, [])

  const ask = (q) => {
    if (!q.trim()) return
    const f = findAnswer(q, faqs)
    setMsgs((m) => [...m, { from: 'me', text: q },
      f ? { from: 'bot', text: f.answer, link: f.link } : { from: 'bot', text: "Sorry, I don't know this one yet 🙏\nPlease call the clinic on 71209979." }])
    setText('')
  }

  return (
    <>
      {hint && !open && (
        <div className="chat-hint">Hi {first} 👋 Need help? Ask me about the clinic.
          <button className="btn btn-sm p-0 ms-1 border-0 text-muted" onClick={() => setHint(false)}><X size={14} /></button>
        </div>
      )}
      {open && (
        <div className="chat-win">
          <div className="chat-head">
            <span className="avatar-sm" style={{ background: 'rgba(255,255,255,.2)', color: '#fff' }}><ToothIcon size={16} /></span>
            <div className="flex-grow-1 lh-sm"><div className="fw-bold">Clinic Assistant</div><small className="opacity-75">Usually replies instantly</small></div>
            <button className="btn btn-sm text-white border-0" onClick={() => setOpen(false)} aria-label="Close chat"><X /></button>
          </div>
          <div className="chat-body" ref={body}>
            {msgs.map((m, i) => (
              <div key={i} className={`msg ${m.from}`}>
                {m.text}
                {m.link && <div className="mt-1"><a href={m.link} target="_blank" rel="noreferrer" className="fw-600">Open in Google Maps →</a></div>}
              </div>
            ))}
            <div className="mt-2">{CHIPS.map((c) => <button key={c} className="chip" onClick={() => ask(c)}>{c}</button>)}</div>
          </div>
          <form className="chat-foot" onSubmit={(e) => { e.preventDefault(); ask(text) }}>
            <input className="form-control" placeholder="Type your question..." value={text} onChange={(e) => setText(e.target.value)} />
            <button className="btn btn-primary" aria-label="Send"><Send size={17} /></button>
          </form>
        </div>
      )}
      <button className="chat-fab" onClick={() => { setOpen(!open); setHint(false) }} aria-label="Chat">💬</button>
    </>
  )
}

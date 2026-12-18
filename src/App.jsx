import { useCallback, useEffect, useRef, useState } from 'react'
import VectorExplorer from './VectorExplorer.jsx'
import RagTrace from './RagTrace.jsx'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, options)
  if (!response.ok) {
    let detail = 'Something went wrong'
    try { detail = (await response.json()).detail || detail } catch {}
    throw new Error(detail)
  }
  return response.status === 204 ? null : response.json()
}

function App() {
  const [documents, setDocuments] = useState([])
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState([])
  const [chats, setChats] = useState([])
  const [chatId, setChatId] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [contextLimit, setContextLimit] = useState(100000)
  const [customBehavior, setCustomBehavior] = useState('')
  const [savingBehavior, setSavingBehavior] = useState(false)
  const [page, setPage] = useState('assistant')
  const fileInput = useRef(null)
  const bottomRef = useRef(null)

  const refresh = useCallback(async () => {
    try { setDocuments(await request('/documents')); setError('') }
    catch (err) { setError(err.message) }
  }, [])

  const loadChats = useCallback(async (selectLatest = false) => {
    try {
      const result = await request('/chats')
      setChats(result)
      if (selectLatest && result.length) {
        setChatId(result[0].id)
        const saved = await request(`/chats/${result[0].id}/messages`)
        setMessages(saved.map(({ role, content }) => ({ role, text: content })))
      }
    } catch (err) { setError(err.message) }
  }, [])

  useEffect(() => { refresh(); loadChats(true); const timer = setInterval(refresh, 2500); return () => clearInterval(timer) }, [refresh, loadChats])
  useEffect(() => { request('/settings/context').then(result => setContextLimit(result.context_window_tokens)).catch(err => setError(err.message)) }, [])
  useEffect(() => { request('/settings/behavior').then(result => setCustomBehavior(result.custom_behavior)).catch(err => setError(err.message)) }, [])
  useEffect(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), [messages])

  async function upload(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setUploading(true); setError('')
    const form = new FormData(); form.append('file', file)
    try { await request('/documents', { method: 'POST', body: form }); await refresh() }
    catch (err) { setError(err.message) }
    finally { setUploading(false) }
  }

  async function remove(doc) {
    if (!window.confirm(`Delete “${doc.filename}” and its indexed chunks?`)) return
    try { await request(`/documents/${doc.id}`, { method: 'DELETE' }); await refresh() }
    catch (err) { setError(err.message) }
  }

  async function send(event) {
    event.preventDefault()
    const value = question.trim()
    if (!value || sending) return
    setMessages(prev => [...prev, { role: 'user', text: value }]); setQuestion(''); setSending(true); setError('')
    try {
      let activeChatId = chatId
      if (!activeChatId) {
        const created = await request('/chats', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: value.slice(0, 80) }) })
        activeChatId = created.id
        setChatId(activeChatId)
      }
      const result = await request('/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: activeChatId, question: value }) })
      setMessages(result.messages.map((message, index) => ({ ...message, citations: message.role === 'assistant' && index === result.messages.length - 1 ? result.citations : undefined, ragTrace: message.role === 'assistant' && index === result.messages.length - 1 ? result.rag_trace : undefined, cached: message.role === 'assistant' && index === result.messages.length - 1 ? result.cached : false })))
      await loadChats()
    } catch (err) { setMessages(prev => [...prev, { role: 'assistant', text: `I couldn't answer that: ${err.message}` }]) }
    finally { setSending(false) }
  }

  function startNewChat() { setChatId(null); setMessages([]); setQuestion('') }

  async function openChat(id) {
    try {
      setChatId(id)
      const saved = await request(`/chats/${id}/messages`)
      setMessages(saved.map(({ role, content }) => ({ role, text: content })))
      setError('')
    } catch (err) { setError(err.message) }
  }

  async function saveContextLimit(value) {
    const next = Number(value)
    try {
      const result = await request('/settings/context', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ context_window_tokens: next }) })
      setContextLimit(result.context_window_tokens)
    } catch (err) { setError(err.message) }
  }

  async function saveBehavior() {
    setSavingBehavior(true); setError('')
    try {
      const result = await request('/settings/behavior', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ custom_behavior: customBehavior }) })
      setCustomBehavior(result.custom_behavior)
    } catch (err) { setError(err.message) }
    finally { setSavingBehavior(false) }
  }

  const readyCount = documents.filter(doc => doc.status === 'ready').length
  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">K</div><div><strong>Knowledge</strong><span>COMPANY AI</span></div></div>
      <div className="workspace-label">WORKSPACE</div>
      <button className={`nav-item ${page === 'assistant' ? 'active' : ''}`} onClick={() => setPage('assistant')}><span className="nav-icon">✳</span> Company assistant</button>
      <button className={`nav-item ${page === 'vectors' ? 'active' : ''}`} onClick={() => setPage('vectors')}><span className="nav-icon">⌘</span> Vector explorer</button>
      <button className="nav-item new-chat" onClick={startNewChat}><span className="nav-icon">＋</span> New chat</button>
      <div className="workspace-label chat-list-label">RECENT CHATS</div>
      <div className="chat-list">{chats.map(chat => <button key={chat.id} className={`nav-item chat-link ${chat.id === chatId ? 'active' : ''}`} title={chat.name} onClick={() => openChat(chat.id)}>{chat.name}</button>)}</div>
      <div className="sidebar-foot"><span className="online-dot" /> Your private knowledge base</div>
    </aside>

    <main className="main">
      <header className="topbar"><div><div className="eyebrow">YOUR WORKSPACE</div><h1>{page === 'vectors' ? 'Vector explorer' : 'Company assistant'}</h1></div><div className="top-status"><span className="online-dot" /> AI ready</div></header>
      {error && <div className="error-banner">{error}<button onClick={() => setError('')}>Dismiss</button></div>}
      {page === 'vectors' ? <VectorExplorer documents={documents} /> : <div className="content-grid">
        <section className="chat-panel">
          <div className="chat-heading"><div><h2>Ask your company knowledge</h2><p>Answers are grounded in the documents your team uploads.</p></div><span className="secure-tag">⌑ &nbsp;Private workspace</span></div>
          <div className="context-setting"><div><strong>Context window</strong><span>{contextLimit.toLocaleString()} tokens</span></div><input aria-label="Context window size" type="range" min="10" max="100000" step="10" value={contextLimit} onChange={event => setContextLimit(Number(event.target.value))} onPointerUp={event => saveContextLimit(event.currentTarget.value)} onKeyUp={event => saveContextLimit(event.currentTarget.value)} /><div className="context-range"><span>10</span><span>100k</span></div><small>Older chat turns are summarized when this limit is reached.</small><div className="behavior-editor"><label htmlFor="custom-behavior">Customize AI behavior</label><small>These preferences apply to answers. System safety and document-grounding rules still apply.</small><textarea id="custom-behavior" maxLength={2000} value={customBehavior} onChange={event => setCustomBehavior(event.target.value)} placeholder="For example: Keep answers concise and explain technical terms." /><div className="behavior-actions"><small>{customBehavior.length}/2000</small><button type="button" onClick={saveBehavior} disabled={savingBehavior}>{savingBehavior ? 'Saving…' : 'Save preferences'}</button></div></div></div>
          <div className="conversation">
            {messages.length === 0 ? <div className="welcome"><div className="welcome-icon">✳</div><h3>What would you like to know?</h3><p>Ask a question about policies, processes, products, or any uploaded company information.</p><div className="suggestions">{['What documents are available?', 'Summarize our latest policy', 'How does our process work?'].map(text => <button key={text} onClick={() => setQuestion(text)}>{text}<span>↗</span></button>)}</div></div> : messages.map((message, index) => <div className={`message ${message.role} ${message.is_summary ? 'summary' : ''}`} key={index}><div className="avatar">{message.role === 'user' ? 'Y' : '✳'}</div><div className="bubble"><div className="message-label">{message.role === 'user' ? 'YOU' : message.is_summary ? 'CONVERSATION SUMMARY' : 'COMPANY ASSISTANT'}{message.cached && <span className="cached"> · CACHED</span>}</div><p>{message.text}</p><RagTrace trace={message.ragTrace} />{!message.ragTrace && message.citations?.length > 0 && <div className="sources"><div className="source-label">SOURCES</div>{message.citations.map((source, i) => <details key={`${source.chunk_id}-${i}`}><summary><span>▤</span>{source.filename}<small>{Math.round(source.score * 100)}% match</small></summary><p>{source.text}</p></details>)}</div>}</div></div>)}
            {sending && <div className="message assistant"><div className="avatar">✳</div><div className="bubble"><div className="message-label">COMPANY ASSISTANT</div><div className="typing"><i /><i /><i /></div></div></div>}
            <div ref={bottomRef} />
          </div>
          <form className="composer" onSubmit={send}><input value={question} onChange={e => setQuestion(e.target.value)} placeholder="Ask a question about your company..." disabled={sending} /><button className="send-button" disabled={!question.trim() || sending} aria-label="Send">↑</button><div className="composer-hint">Answers use your uploaded documents as their source.</div></form>
        </section>

        <aside className="docs-panel"><div className="docs-title"><div><div className="eyebrow">KNOWLEDGE BASE</div><h2>Documents <span>{documents.length}</span></h2></div><button className="icon-button" onClick={refresh} title="Refresh">↻</button></div>
          <label className={`upload-box ${uploading ? 'disabled' : ''}`}><input ref={fileInput} type="file" accept=".pdf,.docx,.txt,.md,.csv" onChange={upload} disabled={uploading} /><span className="upload-icon">↑</span><strong>{uploading ? 'Uploading…' : 'Add documents'}</strong><span>PDF, DOCX, TXT, MD, CSV · up to 25 MB</span><span className="browse">Browse files</span></label>
          <div className="doc-summary"><span>{readyCount} ready to search</span><span>{documents.length - readyCount} processing</span></div>
          <div className="document-list">{documents.length === 0 ? <div className="empty-docs">Your uploaded files will appear here.</div> : documents.map(doc => <article className="document-card" key={doc.id}><div className={`file-type ${doc.filename.split('.').pop().toLowerCase()}`}>{doc.filename.split('.').pop().slice(0, 4)}</div><div className="doc-info"><a href={`${API}/documents/${doc.id}/content`} target="_blank" rel="noreferrer" title={`View ${doc.filename}`}>{doc.filename}</a><span>{doc.status === 'ready' ? `${doc.chunk_count} sections · Ready` : doc.status === 'failed' ? doc.error || 'Processing failed' : doc.status === 'deleting' ? 'Deleting…' : `${doc.progress}% · ${doc.status === 'queued' ? 'Waiting in queue' : 'Processing'}`}</span>{!['ready', 'failed', 'deleting'].includes(doc.status) && <div className="progress-track"><i style={{ width: `${Math.max(doc.progress, 4)}%` }} /></div>}</div><button className="delete-button" onClick={() => remove(doc)} disabled={doc.status === 'deleting'} title="Delete document">×</button></article>)}</div>
          <div className="privacy-note"><span>⌑</span><p>Documents are indexed securely. The assistant answers using retrieved company content.</p></div>
        </aside>
      </div>}
      <footer className="footer"><span>Company Knowledge Assistant</span><span><i className="online-dot" /> Connected to your knowledge base</span></footer>
    </main>
  </div>
}

export default App

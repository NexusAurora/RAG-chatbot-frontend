import { useEffect, useState } from 'react'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

async function request(path, options) {
  const response = await fetch(`${API}${path}`, options)
  if (!response.ok) throw new Error((await response.json()).detail || 'Request failed')
  return response.json()
}

export default function VectorExplorer({ documents }) {
  const [documentId, setDocumentId] = useState('')
  const [data, setData] = useState({ points: [] })
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [nextOffset, setNextOffset] = useState(null)

  async function load() {
    setLoading(true); setError('')
    try { const result = await request(`/vectors?limit=100${documentId ? `&document_id=${documentId}` : ''}`); setData(result); setNextOffset(result.next_offset); setResults(null) }
    catch (err) { setError(err.message) }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [documentId])

  async function loadMore() {
    if (!nextOffset || loading) return
    setLoading(true)
    try {
      const result = await request(`/vectors?limit=100&offset=${encodeURIComponent(nextOffset)}${documentId ? `&document_id=${documentId}` : ''}`)
      setData(current => ({ ...result, points: [...current.points, ...result.points] }))
      setNextOffset(result.next_offset)
    } catch (err) { setError(err.message) }
    finally { setLoading(false) }
  }

  async function search(event) {
    event.preventDefault()
    if (!query.trim()) return
    setLoading(true); setError('')
    try { setResults((await request('/vectors/search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query, limit: 20 }) })).results) }
    catch (err) { setError(err.message) }
    finally { setLoading(false) }
  }

  const points = results || data.points || []
  return <section className="vector-page">
    <div className="vector-heading"><div><div className="eyebrow">VECTOR DATABASE</div><h2>Explore indexed knowledge</h2><p>Inspect stored chunks, their source documents, embeddings, and similarity search results.</p></div><button className="icon-button" onClick={load} title="Reload chunks">↻</button></div>
    <div className="vector-stats"><div><span>COLLECTION</span><strong>{data.collection || '—'}</strong></div><div><span>POINTS</span><strong>{data.points_count ?? data.points.length}</strong></div><div><span>VECTOR DIMENSIONS</span><strong>{data.vector_size ?? '—'}</strong></div></div>
    <form className="vector-search" onSubmit={search}><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by meaning, e.g. parental leave policy" /><button disabled={loading || !query.trim()}>{loading ? 'Searching…' : 'Vector search'}</button>{results && <button type="button" className="clear-search" onClick={load}>Show all chunks</button>}</form>
    <div className="vector-controls"><label>Source document<select value={documentId} onChange={e => setDocumentId(e.target.value)}><option value="">All documents</option>{documents.map(doc => <option key={doc.id} value={doc.id}>{doc.filename}</option>)}</select></label><span>{results ? `${points.length} nearest matches` : `${points.length} chunks shown`}</span></div>
    {error && <div className="error-banner">{error}</div>}
    <div className="vector-list">{points.length === 0 && <div className="vector-empty">{loading ? 'Loading vectors…' : 'No indexed chunks found.'}</div>}{points.map(point => {
      const payload = point.payload || {}; const vector = Array.isArray(point.vector) ? point.vector : []
      return <details className="vector-card" key={point.id}><summary><span className="chunk-badge">#{payload.chunk_id ?? '—'}</span><span className="vector-doc"><strong>{payload.filename || 'Unknown document'}</strong><small>{payload.document_id || 'No document ID'} · point {point.id}</small></span>{point.score != null && <span className="match-score">{(point.score * 100).toFixed(1)}% match</span>}<span className="vector-size">{vector.length || '—'} dims</span></summary><div className="chunk-content"><div className="chunk-source">Chunk text</div><p>{payload.text || 'No text stored in this point.'}</p><div className="chunk-source">Embedding · {vector.length} values</div><code className="embedding-preview">{vector.length ? `[${vector.slice(0, 12).map(n => Number(n).toFixed(5)).join(', ')}${vector.length > 12 ? `, … ${vector.length - 12} more` : ''}]` : 'Vector not included in this result'}</code><small className="point-id">Point ID: {point.id}</small></div></details>
    })}{!results && nextOffset && <button className="load-more-vectors" onClick={loadMore} disabled={loading}>{loading ? 'Loading…' : 'Load more chunks'}</button>}</div>
  </section>
}

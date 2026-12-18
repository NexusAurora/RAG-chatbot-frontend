export default function RagTrace({ trace }) {
  if (!trace) return null
  const chunks = trace.retrieved_chunks || []
  return <details className="rag-trace" open>
    <summary><span>RAG PROCESS</span><small>{chunks.length} chunks retrieved</small><b>⌄</b></summary>
    <div className="rag-flow"><div><i>1</i><span><strong>Query</strong><small>{trace.query}</small></span></div><div><i>2</i><span><strong>Query embedding</strong><small>{trace.embedding_model} · {trace.query_embedding_dimensions} dimensions</small></span></div><div><i>3</i><span><strong>Vector search</strong><small>{trace.collection} · top {trace.retrieval_limit}</small></span></div><div><i>4</i><span><strong>Answer generation</strong><small>{trace.chat_model}</small></span></div></div>
    {trace.query_embedding?.length > 0 && <details className="prompt-inspector"><summary>Query embedding values <small>{trace.query_embedding.length} floats</small></summary><code className="embedding-preview">[{trace.query_embedding.map(value => Number(value).toFixed(6)).join(', ')}]</code></details>}
    <div className="rag-section-title">Retrieved chunks <small>Similarity scores are not probabilities</small></div>
    {chunks.length === 0 ? <p className="rag-empty">No matching chunks were returned.</p> : chunks.map((chunk, i) => <details className="rag-chunk" key={`${chunk.document_id}-${chunk.chunk_id}-${i}`}><summary><span className="rag-rank">{i + 1}</span><span className="rag-chunk-name"><strong>{chunk.filename} · chunk {chunk.chunk_id}</strong><small>{chunk.document_id}</small></span><span className="rag-score">{Number(chunk.score).toFixed(6)}<small>{(chunk.score * 100).toFixed(2)}%</small></span></summary><p>{chunk.text}</p></details>)}
    <details className="prompt-inspector"><summary>Prompt sent to the chat model <small>{trace.prompt_messages?.length || 0} messages · temperature 0.2</small></summary>{trace.prompt_messages?.length ? trace.prompt_messages.map((message, i) => <div className="prompt-message" key={i}><strong>{message.role}</strong><pre>{message.content}</pre></div>) : <p className="rag-empty">No generation prompt was sent for this response.</p>}</details>
  </details>
}

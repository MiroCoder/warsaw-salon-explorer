import React from 'react'
import './App.css'

const API = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '') + '/api/salons'
const PHOTO = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ee/2019_Warszawa_widok_z_PKiN_na_zach%C3%B3d%2C_2.jpg/1280px-2019_Warszawa_widok_z_PKiN_na_zach%C3%B3d%2C_2.jpg'
const PAGE_SIZE = 9
const EMPTY = { name: '', address: '', district: '', phone: '', website: '', services: '', priceRange: '', rating: '', reviewCount: '' }
const visible = value => value != null && !/^(?:not listed.*|n\/a|unknown|-)$/i.test(String(value).trim()) && String(value).trim() !== ''
const display = value => visible(value) ? String(value) : 'Not listed'
const normalize = value => String(value ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/ł/g, 'l').replace(/Ł/g, 'L').toLowerCase()
const serviceList = value => visible(value) ? String(value).split(',').map(s => s.trim()).filter(Boolean) : []
const safeWebsite = value => { try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) ? url.href : null } catch { return null } }
const phoneLink = value => visible(value) && /^\+?[\d\s().-]+$/.test(value) ? 'tel:' + value.replace(/[^\d+]/g, '') : null
const number = value => value === '' || value == null ? null : Number(value)
const rank = s => visible(s.rating) ? Number(s.rating) : -1
const basicAuth = (username, password) => 'Basic ' + btoa(Array.from(new TextEncoder().encode(`${username}:${password}`), b => String.fromCharCode(b)).join(''))

function Arrow({ diagonal = false }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{diagonal ? <path d="M6 18 18 6M7 6h11v11"/> : <path d="M4 12h15m-6-6 6 6-6 6"/>}</svg>
}
function SearchIcon() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4 4"/></svg> }
function Star() { return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 2.7 2.8 5.7 6.3.9-4.6 4.5 1.1 6.3-5.6-3-5.6 3 1.1-6.3-4.6-4.5 6.3-.9z"/></svg> }

class App extends React.Component {
  state = { salons: [], loading: true, error: '', search: '', district: '', sort: 'rating', limit: PAGE_SIZE, selected: null, editing: false, draft: null, username: 'admin', password: '', saving: false, saveError: '', manage: false, photoLoaded: false }
  dialog = null
  mounted = false
  loadController = null

  componentDidMount() { this.mounted = true; this.load() }
  componentWillUnmount() { this.mounted = false; this.loadController?.abort() }
  componentDidUpdate(prevProps, prevState) {
    if (!prevState.selected && this.state.selected && this.dialog && !this.dialog.open) this.dialog.showModal()
  }
  load = async () => {
    this.loadController?.abort()
    const controller = new AbortController()
    this.loadController = controller
    this.setState({ loading: true, error: '' })
    try {
      const response = await fetch(API, { signal: controller.signal })
      if (!response.ok) throw new Error('Unable to load salon directory.')
      const salons = await response.json()
      if (!Array.isArray(salons)) throw new Error('Unexpected API response.')
      if (this.mounted && !controller.signal.aborted) this.setState({ salons, loading: false })
    } catch (error) {
      if (this.mounted && error.name !== 'AbortError') this.setState({ loading: false, error: 'Could not load the directory. Check that the backend is running and try again.' })
    }
  }
  changeFilter = (key, value) => this.setState({ [key]: value, limit: PAGE_SIZE })
  open = salon => this.setState({ selected: salon, editing: false, draft: null, password: '', saveError: '' })
  create = () => this.setState({ selected: { ...EMPTY }, editing: true, draft: { ...EMPTY }, password: '', saveError: '' })
  close = () => { if (!this.state.saving) this.setState({ selected: null, editing: false, draft: null, password: '', saveError: '' }) }
  edit = () => this.setState(s => ({ editing: true, draft: { ...s.selected }, password: '', saveError: '' }))
  updateDraft = (key, value) => this.setState(s => ({ draft: { ...s.draft, [key]: value } }))
  save = async event => {
    event.preventDefault()
    const { draft, username, password } = this.state
    const payload = { ...draft, name: draft.name.trim(), rating: number(draft.rating), reviewCount: number(draft.reviewCount) }
    if (!payload.name) { this.setState({ saveError: 'Enter a salon name.' }); return }
    this.setState({ saving: true, saveError: '' })
    try {
      const existing = draft.id != null
      const response = await fetch(existing ? `${API}/${encodeURIComponent(draft.id)}` : API, { method: existing ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json', Authorization: basicAuth(username, password) }, body: JSON.stringify(payload) })
      if (!response.ok) throw new Error(response.status === 401 || response.status === 403 ? 'Admin credentials were rejected.' : `Unable to save (${response.status}).`)
      const saved = await response.json()
      if (!this.mounted) return
      this.setState(s => ({ salons: existing ? s.salons.map(item => item.id === saved.id ? saved : item) : [...s.salons, saved], selected: saved, draft: null, editing: false, saving: false, password: '', saveError: '' }))
    } catch (error) { if (this.mounted) this.setState({ saving: false, password: '', saveError: error.message || 'Unable to save.' }) }
  }
  renderDetails() {
    const { selected: s, editing, draft, username, password, saving, saveError, manage } = this.state
    if (!s) return null
    const web = safeWebsite(s.website), tel = phoneLink(s.phone)
    const fields = [['name','Salon name'],['district','District'],['phone','Phone'],['address','Address'],['website','Website'],['priceRange','Price range'],['rating','Rating'],['reviewCount','Review count'],['services','Services']]
    return <dialog ref={node => { this.dialog = node }} className="salon-dialog" aria-labelledby="dialog-title" onCancel={event => { event.preventDefault(); this.close() }} onClick={event => { if(event.target === event.currentTarget) this.close() }}>
      <div className="dialog-inner">
        <div className="dialog-top"><span className="eyebrow">{editing ? 'DIRECTORY MANAGEMENT' : display(s.district)}</span><button type="button" className="close" aria-label="Close details" disabled={saving} onClick={this.close}>×</button></div>
        <h2 id="dialog-title">{editing ? (draft.id == null ? 'Add a salon' : 'Edit salon') : s.name}</h2>
        {editing ? <form onSubmit={this.save} className="edit-form">
          <div className="fields">{fields.map(([key,label]) => <label key={key} className={['name','address','services'].includes(key) ? 'wide' : ''}>{label}{key === 'services' ? <textarea rows="3" value={draft[key] ?? ''} onChange={e => this.updateDraft(key,e.target.value)}/> : <input required={key === 'name'} type={['rating','reviewCount'].includes(key) ? 'number' : 'text'} min={['rating','reviewCount'].includes(key) ? 0 : undefined} max={key === 'rating' ? 5 : undefined} step={key === 'rating' ? '0.1' : key === 'reviewCount' ? '1' : undefined} value={draft[key] ?? ''} onChange={e => this.updateDraft(key,e.target.value)}/>}</label>)}</div>
          <div className="admin-fields"><label>Admin username<input required autoComplete="username" value={username} onChange={e=>this.setState({username:e.target.value})}/></label><label>Admin password<input required type="password" autoComplete="current-password" value={password} onChange={e=>this.setState({password:e.target.value})}/></label></div>
          {saveError && <p className="error" role="alert">{saveError}</p>}
          <div className="dialog-actions"><button className="button secondary" type="button" disabled={saving} onClick={()=> draft.id == null ? this.close() : this.setState({editing:false,draft:null,password:'',saveError:''})}>Cancel</button><button className="button primary" disabled={saving}>{saving ? 'Saving…' : 'Save salon'} <Arrow/></button></div>
        </form> : <div className="contents">
          <p className="dialog-address">{display(s.address)}</p>
          <div className="detail-facts"><div><span>Rating</span><strong>{visible(s.rating) ? Number(s.rating).toFixed(1) : '—'} <small>{visible(s.reviewCount) ? `${Number(s.reviewCount).toLocaleString('en-US')} reviews` : ''}</small></strong></div><div><span>Price range</span><strong>{display(s.priceRange)}</strong></div></div>
          <h3>Services</h3><div className="tags">{serviceList(s.services).length ? serviceList(s.services).map((tag,i)=><span key={i}>{tag}</span>) : <span>Not listed</span>}</div>
          <dl className="contact"><div><dt>Phone</dt><dd>{tel ? <a href={tel}>{s.phone}</a> : 'Not listed'}</dd></div><div><dt>Website</dt><dd>{web ? <a href={web} target="_blank" rel="noreferrer">Visit website <Arrow diagonal/></a> : 'Not listed'}</dd></div></dl>
          <div className="dialog-actions">{manage && <button className="button secondary" onClick={this.edit}>Edit salon</button>}{web && <a className="button primary" href={web} target="_blank" rel="noreferrer">Visit salon <Arrow diagonal/></a>}</div>
        </div>}
      </div>
    </dialog>
  }
  render() {
    const { salons, loading, error, search, district, sort, limit, manage } = this.state
    const districts = [...new Set(salons.map(s => s.district).filter(visible))].sort((a,b)=>a.localeCompare(b,'pl'))
    const filtered = salons.filter(s => (!district || s.district === district) && normalize([s.name,s.address,s.district,s.services].join(' ')).includes(normalize(search.trim()))).sort((a,b)=>sort === 'name' ? a.name.localeCompare(b.name,'pl') : sort === 'reviews' ? (Number(b.reviewCount)||0)-(Number(a.reviewCount)||0) : rank(b)-rank(a) || (Number(b.reviewCount)||0)-(Number(a.reviewCount)||0))
    return <main className="app" id="top">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-art" aria-hidden="true"><div className="architecture"/><img className="hero-photo" src={PHOTO} alt="" referrerPolicy="no-referrer" onLoad={()=>this.setState({photoLoaded:true})} onError={e=>{ e.currentTarget.hidden=true; this.setState({photoLoaded:false}) }}/></div>
        <header className="header"><a href="#top" className="wordmark" aria-label="Warsaw home">WARSAW<span>.</span></a><nav aria-label="Main navigation"><a href="#directory">Explore</a><button type="button" aria-pressed={manage} onClick={()=>{this.setState(s=>({manage:!s.manage}));document.getElementById('directory')?.scrollIntoView({behavior:'smooth'})}}>{manage ? 'Exit admin' : 'Manage'}</button></nav></header>
        <div className="hero-content"><span className="eyebrow">WARSAW, POLAND / BEAUTY DIRECTORY</span><h1 id="hero-title">Discover beauty<br/>across Warsaw.</h1><p>Find your next salon. Compare services, prices and ratings.</p><a className="button primary" href="#directory">Explore salons <Arrow/></a></div>
        <div className="hero-stats"><div><strong>{loading || error ? '—' : salons.length}</strong><span>Salons</span></div><div><strong>{loading || error ? '—' : districts.length}</strong><span>Districts</span></div></div>
        {this.state.photoLoaded && <div className="photo-credit"><a href="https://commons.wikimedia.org/wiki/File:2019_Warszawa_widok_z_PKiN_na_zach%C3%B3d,_2.jpg" target="_blank" rel="noreferrer">Warsaw / Cybularny · CC0</a></div>}
      </section>
      <section className="directory" id="directory" aria-labelledby="directory-title">
        <div className="section-heading"><div><span className="eyebrow">THE DIRECTORY</span><h2 id="directory-title">Find your salon.</h2></div>{manage && <button type="button" className="button primary" onClick={this.create}>Add salon +</button>}</div>
        <div className="filter-bar"><label className="search-box"><SearchIcon/><input aria-label="Search salons" placeholder="Search by name or service" value={search} onChange={e=>this.changeFilter('search',e.target.value)}/>{search && <button type="button" aria-label="Clear search" onClick={()=>this.changeFilter('search','')}>×</button>}</label><select aria-label="Filter by district" value={district} onChange={e=>this.changeFilter('district',e.target.value)}><option value="">All districts</option>{districts.map(d=><option key={d}>{d}</option>)}</select><select aria-label="Sort salons" value={sort} onChange={e=>this.changeFilter('sort',e.target.value)}><option value="rating">Top rated</option><option value="reviews">Most reviewed</option><option value="name">Name A–Z</option></select></div>
        {loading ? <p role="status" className="state-message">Loading directory…</p> : error ? <div className="state-message" role="alert"><p>{error}</p><button className="button secondary" onClick={this.load}>Try again</button></div> : <div className="contents"><div className="result-line"><span role="status">{filtered.length} {filtered.length === 1 ? 'salon' : 'salons'}</span><span>{manage ? 'ADMIN MODE' : 'WARSAW / PL'}</span></div>
        <div className="salon-grid">{filtered.slice(0,limit).map(s=><button type="button" key={s.id} className="salon-card" onClick={()=>this.open(s)}><div className="card-meta"><span>{display(s.district)}</span><span className="rating"><Star/>{visible(s.rating) ? Number(s.rating).toFixed(1) : '—'}</span></div><h3>{s.name}</h3><p className="address">{display(s.address)}</p><p className="services">{serviceList(s.services).slice(0,3).join(' · ') || 'Services not listed'}</p><div className="card-footer"><span>{display(s.priceRange)}</span><span className="card-arrow" aria-hidden="true"><Arrow diagonal/></span></div></button>)}</div>
        {!filtered.length && <div className="state-message"><p>No salons match your filters.</p><button className="button secondary" onClick={()=>this.setState({search:'',district:'',limit:PAGE_SIZE})}>Clear filters</button></div>}
        {limit < filtered.length && <div className="load-more"><button className="button secondary" onClick={()=>this.setState(s=>({limit:s.limit+PAGE_SIZE}))}>Show more salons <Arrow/></button></div>}</div>}
      </section>
      <footer><a className="wordmark" href="#top">WARSAW<span>.</span></a><span>Salon Explorer · Independent software project</span><a href="#top">Back to top ↑</a></footer>
      {this.renderDetails()}
    </main>
  }
}
export default App

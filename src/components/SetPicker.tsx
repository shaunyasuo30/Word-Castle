import { useState } from 'react'
import { ArrowLeft, BookOpen, PawPrint, Play, Plus, Rocket, Search, Trees, X } from 'lucide-react'
import type { VocabularySet } from '../types/vocabulary'
import BrandMark from './BrandMark'

export default function SetPicker({sets,back,library,start}: {
  sets: VocabularySet[]; back:()=>void; library:()=>void; start:(id:string)=>void
}) {
  const [query,setQuery] = useState('')
  const search = query.trim().toLowerCase()
  const matches = sets.filter(set => set.name.toLowerCase().includes(search) ||
    set.words.some(w => w.word.toLowerCase().includes(search) || w.meaning.toLowerCase().includes(search)))
  return <main className="page-shell selection-page">
    <header className="topbar">
      <button className="back-button" onClick={back}><ArrowLeft size={18}/> Trang chủ</button>
      <span className="brand-mini"><BrandMark/> WORD CASTLE</span>
      <button className="back-button" onClick={library}><BookOpen size={18}/> Kho từ vựng</button>
    </header>
    <div className="selection-heading">
      <div><span className="eyebrow">BẢN ĐỒ LUYỆN TẬP</span><h1>Chọn bộ từ để chơi</h1>
        <p>{sets.length} bộ từ · Mỗi từ là một con rồng cần đánh bại.</p></div>
      <label className="quest-search"><Search size={19}/>
        <input value={query} onChange={event=>setQuery(event.target.value)} aria-label="Tìm bộ từ" placeholder="Tìm tên bộ, từ hoặc nghĩa…"/>
        {query && <button aria-label="Xóa tìm kiếm" onClick={()=>setQuery('')}><X size={16}/></button>}
      </label>
    </div>
    {search && !matches.length && <p className="empty-copy">Không tìm thấy bộ từ phù hợp.</p>}
    <div className="selection-grid">
      {matches.map(set => {
        const index = sets.indexOf(set)
        const Icon = set.id==='sample-animals'?PawPrint:set.id==='sample-vehicles'?Rocket:set.id==='sample-nature'?Trees:BookOpen
        return <article className="choice-card" key={set.id}>
          <div className={'choice-icon choice-'+index%3}><Icon size={25}/></div>
          <span className="choice-label">{set.words.length} TỪ</span>
          <h2>{set.name}</h2>
          <p>{set.words.slice(0,4).map(w=>w.word).join('  ·  ') || 'Thêm từ để bắt đầu luyện tập.'}</p>
          <button className="button button-primary" onClick={()=>start(set.id)} disabled={!set.words.length}>
            <Play size={16} fill="currentColor"/>{set.words.length?'Bắt đầu':'Bộ từ trống'}
          </button>
        </article>
      })}
      <button className="choice-add" onClick={library}><span><Plus/></span><strong>Tạo bộ từ mới</strong><small>Thêm từ bạn muốn luyện</small></button>
    </div>
  </main>
}

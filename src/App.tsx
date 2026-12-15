import CastlePreview from './components/CastlePreview'
import SetPicker from './components/SetPicker'
import BrandMark from './components/BrandMark'
import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, BarChart3, BookOpen, Headphones, Keyboard, Moon, Play, Sparkles, Sun } from 'lucide-react'
import VocabularyPage from './components/VocabularyPage'
import GamePage from './components/GamePage'
import StatisticsPage from './components/StatisticsPage'
import Snowfall from './components/Snowfall'
import { learningStatsStorage } from './services/learningStatsStorage'
import { vocabularyStorage } from './services/vocabularyStorage'
import type { VocabularySet } from './types/vocabulary'
import { loadTheme, saveTheme } from './theme'
import { soundEffects } from './services/soundEffects'
import { speechService } from './services/speechService'
import { getAudioVolume } from './services/audioVolume'

type Page = 'home' | 'library' | 'select' | 'game' | 'stats'

export default function App() {
  const [sets, setSets] = useState<VocabularySet[]>(vocabularyStorage.load)
  const [page, setPage] = useState<Page>('home')
  const [selectedId, setSelectedId] = useState('')
  const [storageError, setStorageError] = useState('')
  const [theme, setTheme] = useState(loadTheme)

  useEffect(() => saveTheme(theme), [theme])
  useEffect(() => {
    const playButtonSound = (event: MouseEvent) => {
      const button = event.target instanceof Element ? event.target.closest('button') : null
      if (button && !button.disabled && !button.hasAttribute('data-no-button-sfx')) soundEffects.play('button')
    }
    document.addEventListener('click', playButtonSound, true)
    return () => document.removeEventListener('click', playButtonSound, true)
  }, [])

  function saveSets(next: VocabularySet[]): void {
    setSets(next)
    try { vocabularyStorage.save(next); setStorageError('') }
    catch { setStorageError('Không thể lưu dữ liệu trên trình duyệt này. Hãy kiểm tra quyền lưu trữ.') }
  }

  function start(id: string): void {
    const set = sets.find(item => item.id === id)
    if (!set || set.words.length === 0) return
    setSelectedId(id)
    setPage('game')
  }

  function applyRestoredData(next: VocabularySet[]): void {
    setSets(next)
    setTheme(loadTheme())
    soundEffects.setMuted(localStorage.getItem('word-castle:sfx-muted') === 'true')
    soundEffects.applyVolume(getAudioVolume())
    speechService.applyVolume(getAudioVolume())
    setStorageError('')
  }

  const recent = useMemo(()=>{
    if (page!=='home') return
    const playable=sets.filter(set=>set.words.length)
    const last=Object.values(learningStatsStorage.load())
      .filter(item=>playable.some(set=>set.id===item.setId))
      .sort((a,b)=>b.lastPlayedAt.localeCompare(a.lastPlayedAt))[0]
    return playable.find(set=>set.id===last?.setId)
  },[page,sets])
  const selected = sets.find(set => set.id === selectedId)

  return <>
    {page==='home' && theme==='night' && <Snowfall />}
    <button className="theme-toggle" type="button" onClick={() => setTheme(current => current === 'night' ? 'day' : 'night')} aria-label={theme === 'night' ? 'Bật chế độ ban ngày' : 'Bật chế độ ban đêm'} aria-pressed={theme === 'day'} title={theme === 'night' ? 'Chế độ ban ngày' : 'Chế độ ban đêm'}>
      {theme === 'night' ? <Sun size={19} /> : <Moon size={19} />}
      <span>{theme === 'night' ? 'Ban ngày' : 'Ban đêm'}</span>
    </button>
    {storageError && <div className="storage-error" role="alert">{storageError}</div>}
    {page === 'home' && <div className="home-page">
      <div className="kingdom-horizon" aria-hidden="true"/>
      <header className="home-nav page-shell"><div className="brand"><BrandMark /><span>WORD<span>CASTLE</span></span></div><nav><button onClick={() => setPage('library')}>Kho từ vựng</button><button onClick={() => setPage('stats')}>Thống kê</button><button className="nav-play" onClick={() => setPage('select')}><Play size={15} fill="currentColor" /> Chơi ngay</button></nav></header>
      <main className="page-shell gate">
        <div className="gate-copy">
          <div className="gate-kicker"><Sparkles size={16}/> LUYỆN NGHE TIẾNG ANH</div>
          <h1>Nghe từ.<br/><em>Bắn chữ.</em><br/>Giữ thành!</h1>
          <p>Nghe tiếng Anh, gõ đúng từng chữ cái và hạ rồng trước khi chúng phá thành.</p>
          <div className="gate-actions">
            <button className="button button-primary button-large" onClick={()=>setPage('select')}><Play size={19} fill="currentColor"/> Bắt đầu chơi <ArrowRight size={18}/></button>
            <button className="button button-outline" onClick={()=>setPage('library')}><BookOpen size={18}/> Kho từ vựng</button>
          </div>
        </div>
        <CastlePreview theme={theme}/>
      </main>
      <section className="guild page-shell">
        {recent ? <button onClick={()=>start(recent.id)}><Headphones/><span><strong>{recent.name}</strong>Chơi lại bộ gần nhất</span><ArrowRight/></button> :
        <button onClick={()=>setPage('select')}><Headphones/><span><strong>{sets.length} bộ từ</strong>Chọn chủ đề luyện nghe</span><ArrowRight/></button>}
        <button onClick={()=>setPage('library')}><Keyboard/><span><strong>{sets.reduce((n,set)=>n+set.words.length,0)} từ trong kho</strong>Tra nghĩa và thêm từ mới</span><ArrowRight/></button>
        <button onClick={()=>setPage('stats')}><BarChart3/><span><strong>Xem thống kê</strong>Điểm số và từ cần ôn</span><ArrowRight/></button>
      </section>
      <footer className="home-footer page-shell"><span>WORD CASTLE © 2026</span><span>Học vui hơn, nhớ lâu hơn ✦</span></footer>
    </div>}
    {page === 'library' && <VocabularyPage sets={sets} onChange={saveSets} onRestore={applyRestoredData} onBack={() => setPage('home')} onPlay={start} />}
    {page === 'stats' && <StatisticsPage onBack={() => setPage('home')} />}
    {page === 'select' && <SetPicker sets={sets} back={()=>setPage('home')} library={()=>setPage('library')} start={start}/>}
    {page === 'game' && selected && <GamePage set={selected} onHome={() => setPage('home')} theme={theme} />}
  </>
}

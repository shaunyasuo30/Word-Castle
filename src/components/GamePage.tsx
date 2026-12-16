import { maps, readMap, saveMap, type MapId } from '../game/maps'
import { modes, readQuality, saveQuality, type QualityMode } from '../game/quality'
import BrandMark from './BrandMark'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Vibrate, VibrateOff, ArrowLeft, Expand, Heart, Home, Minimize, Pause, Play, RotateCcw, Volume1, Volume2, VolumeX } from 'lucide-react'
import { GameEngine } from '../game/GameEngine'
import { DIFFICULTY_SPEED, FALL_SPEED, GAME_CONFIG, type Difficulty } from '../game/config'
import { selectPracticeWords } from '../game/practice'
import { runSession, type DrawScene } from '../game/sessionLoop'
import SceneViewport from './SceneViewport'
import type { GameSnapshot } from '../game/types'
import { speechService, type Accent } from '../services/speechService'
import { soundEffects } from '../services/soundEffects'
import { getAudioVolume, setAudioVolume } from '../services/audioVolume'
import type { VocabularySet } from '../types/vocabulary'
import type { Theme } from '../theme'
import type { VocabularyItem } from '../types/vocabulary'
import { learningStatsStorage } from '../services/learningStatsStorage'
import { gameHistoryStorage, type PracticeMode } from '../services/gameHistoryStorage'

interface Props { set: VocabularySet; onHome: () => void; theme?: Theme }

function savedSpeed(): number {
  try {
    const value = Number(localStorage.getItem('word-castle:fall-speed'))
    return value >= FALL_SPEED.min && value <= FALL_SPEED.max ? value : FALL_SPEED.default
  } catch { return FALL_SPEED.default }
}

function savedDifficulty(): Difficulty {
  try {
    const value = localStorage.getItem('word-castle:difficulty:v1')
    if (value === 'easy' || value === 'normal' || value === 'hard' || value === 'custom') return value
    return localStorage.getItem('word-castle:fall-speed') === null ? 'normal' : 'custom'
  } catch { return 'normal' }
}

function handleLetterInput(engine: GameEngine | null, letter: string): void {
  engine?.shoot(letter)
}

function GameSession({ set, onHome, onReplay, onReview, forcedWords, theme = 'night' }: Props & {
  onReplay: () => void
  onReview: (wordIds: string[]) => void
  forcedWords: VocabularyItem[] | null
}) {
  const frameRef = useRef<HTMLDivElement>(null)
  const engineRef = useRef<GameEngine | null>(null)
  const scene = useRef<DrawScene | null>(null)
  const [graphics, setGraphics] = useState<'loading' | '3d' | 'failed'>('loading')
  const pauseSession = useCallback(() => {
    const engine = engineRef.current
    if (!engine?.started || engine.paused) return
    engine.pause()
    if (engine.paused) {
      speechService.stop()
      soundEffects.stopMusic()
    }
  }, [])
  const handleSceneFailure = useCallback(() => {
    scene.current = null
    pauseSession()
    setGraphics('failed')
  }, [pauseSession])
  useEffect(() => {
    if (graphics !== 'loading') return
    const timeout = window.setTimeout(handleSceneFailure, 15000)
    return () => window.clearTimeout(timeout)
  }, [graphics, handleSceneFailure])
  const connect = useCallback((draw: DrawScene | null) => {
    scene.current = draw
    if (draw) setGraphics('3d')
  }, [])
  useEffect(() => {
    const hide = () => { if (document.hidden) pauseSession() }
    document.addEventListener('visibilitychange', hide)
    return () => document.removeEventListener('visibilitychange', hide)
  }, [pauseSession])
  const [mode, setMode] = useState<PracticeMode>(forcedWords ? 'review' : 'all')
  const [difficulty, setDifficulty] = useState<Difficulty>(savedDifficulty)
  const [speed, setSpeed] = useState(() => {
    const chosen = savedDifficulty()
    return chosen === 'custom' ? savedSpeed() : DIFFICULTY_SPEED[chosen]
  })
  const selectedWords = useMemo(() => forcedWords ?? selectPracticeWords(
    set.words, set.id, mode, learningStatsStorage.load(), gameHistoryStorage.load(),
  ), [forcedWords, mode, set])
  const modeRef = useRef(mode)
  const difficultyRef = useRef(difficulty)
  modeRef.current = mode
  difficultyRef.current = difficulty
  const [volume, setVolume] = useState(getAudioVolume)
  const [shakeEnabled,setShakeEnabled] = useState(() => {
    try { return localStorage.getItem('word-castle:shake') !== 'off' } catch { return true }
  })
  function toggleShake() {
    setShakeEnabled(!shakeEnabled)
    try { localStorage.setItem('word-castle:shake',shakeEnabled ? 'off' : 'on') } catch { /* session only */ }
  }
  const [muted, setMuted] = useState(() => soundEffects.isMuted())
  const [fullscreen, setFullscreen] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [snapshot, setSnapshot] = useState<GameSnapshot>(() => new GameEngine(selectedWords, GAME_CONFIG).snapshot)
  const [progressError, setProgressError] = useState('')
  const [voices, setVoices] = useState(() => speechService.getEnglishVoices())
  const [accent, setAccent] = useState<Accent>(() => speechService.getAccent())
  const [voiceURI, setVoiceURI] = useState(() => speechService.getSelectedVoiceURI())
  const [recording, setRecording] = useState(() => speechService.getCurrentRecording())
  const [mapId,setMapId] = useState(readMap)
  const [quality,setQuality] = useState(readQuality)
  const qualityRef = useRef(quality)
  const themeRef = useRef(theme)
  themeRef.current = theme
  const speechAvailable = speechService.supported()
  const activeVoice = voices.find(voice => voice.voiceURI === voiceURI) ?? voices[0]

  useEffect(() => speechService.subscribeVoices(() => setVoices(speechService.getEnglishVoices())), [])
  useEffect(() => speechService.subscribeRecording(setRecording), [])
  useEffect(() => {
    const onFullscreenChange = () => {
      setExpanded(false)
      setFullscreen(document.fullscreenElement === frameRef.current)
    }
    const exitExpanded = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setExpanded(false)
    }
    document.addEventListener('fullscreenchange', onFullscreenChange)
    window.addEventListener('keydown', exitExpanded)
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange)
      window.removeEventListener('keydown', exitExpanded)
    }
  }, [])

  useEffect(() => {
    const engine = new GameEngine(selectedWords, { ...GAME_CONFIG, fallingSpeed: speed })
    engineRef.current = engine
    engine.onChange = setSnapshot
    engine.onSound = event => soundEffects.play(event,event === 'roar' ? (engine.wordX-500)/200 : engine.attackColumn*.31)
    engine.onWord = word => {
      speechService.prefetch(engine.queue.slice(0, 3).map(item => item.word))
      speechService.speak(word)
    }
    engine.onFinish = result => {
      const playedAt = new Date().toISOString()
      try { learningStatsStorage.recordResults(set, result.wordResults, playedAt) }
      catch { setProgressError('Không thể lưu thống kê học tập trên trình duyệt này.') }
      try {
        gameHistoryStorage.add({
          id: `${Date.now()}-${Math.random()}`, playedAt, setId: set.id, setName: set.name,
          mode: modeRef.current, difficulty: difficultyRef.current, score: result.score,
          accuracy: result.correctKeys + result.wrongKeys
            ? Math.round(result.correctKeys / (result.correctKeys + result.wrongKeys) * 100) : 0,
          completed: result.destroyed, missed: result.missed, duration: Math.round(result.elapsed),
          wordResults: result.wordResults,
        })
      } catch { setProgressError('Không thể lưu lịch sử ván trên trình duyệt này.') }
    }
    setSnapshot(engine.snapshot)
    const stopLoop = runSession(engine, themeRef, scene, handleSceneFailure, qualityRef)
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey ||
        !/^[a-z]$/i.test(event.key) ||
        (event.target instanceof HTMLElement &&
          event.target.closest('input, select, textarea, [contenteditable="true"]'))) return
      handleLetterInput(engineRef.current, event.key)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      stopLoop()
      window.removeEventListener('keydown', onKeyDown)
      speechService.stop()
      soundEffects.stopMusic()
      engineRef.current = null
    }
  }, [set, selectedWords, handleSceneFailure])

  const ended = snapshot.state === 'GAME_OVER' || snapshot.state === 'VICTORY'
  const accuracy = snapshot.correctKeys + snapshot.wrongKeys
    ? Math.round(snapshot.correctKeys / (snapshot.correctKeys + snapshot.wrongKeys) * 100) : 0
  const reviewIds = snapshot.wordResults.filter(result => result.outcome === 'missed' || result.wrongLetters > 0).map(result => result.wordId)
  const replaySpeech = (slow = false) => {
    if (!snapshot.paused && snapshot.activeWord && snapshot.state === 'PLAYING') speechService.speak(snapshot.activeWord.word, slow)
  }
  const beginGame = () => {
    soundEffects.unlock()
    void soundEffects.preload()
    soundEffects.play('start')
    speechService.prefetch(engineRef.current?.queue.slice(0, 6).map(item => item.word) ?? [])
    speechService.prime()
    engineRef.current?.begin()
  }
  const changeVoice = (uri: string) => {
    speechService.selectVoice(uri)
    setVoiceURI(uri)
  }
  const changeAccent = (next: Accent) => {
    speechService.setAccent(next)
    setAccent(next)
    setVoiceURI('')
    setVoices(speechService.getEnglishVoices())
    if (!snapshot.paused && snapshot.state === 'PLAYING' && snapshot.activeWord) speechService.speak(snapshot.activeWord.word)
  }
  const changeSpeed = (value: number) => {
    setSpeed(value)
    setDifficulty('custom')
    engineRef.current?.setFallingSpeed(value)
    try { localStorage.setItem('word-castle:fall-speed', String(value)) } catch { /* keep current session setting */ }
    try { localStorage.setItem('word-castle:difficulty:v1', 'custom') } catch { /* keep current session setting */ }
  }
  const changeDifficulty = (next: Difficulty) => {
    setDifficulty(next)
    const value = next === 'custom' ? savedSpeed() : DIFFICULTY_SPEED[next]
    setSpeed(value)
    engineRef.current?.setFallingSpeed(value)
    try { localStorage.setItem('word-castle:difficulty:v1', next) } catch { /* keep current session setting */ }
  }
  const changeVolume = (value: number) => {
    const next = setAudioVolume(value)
    setVolume(next)
    soundEffects.applyVolume(next)
    speechService.applyVolume(next)
  }
  const toggleFullscreen = async () => {
    if (expanded) return setExpanded(false)
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {})
      return
    }
    const frame = frameRef.current
    if (!frame) return
    try {
      await frame.requestFullscreen()
    } catch {
      setExpanded(true)
    }
  }
  const toggleSounds = () => {
    soundEffects.setMuted(!muted)
    setMuted(!muted)
  }
  const togglePause = () => {
    const engine = engineRef.current
    if (!engine || !scene.current) return
    if (engine.paused) {
      engine.resume()
      if (engine.state === 'PLAYING' && engine.word) speechService.speak(engine.word.word)
    } else pauseSession()
  }

  useEffect(() => {
    if (!snapshot.started || ended) return
    function shortcut(event: KeyboardEvent) {
      if (event.altKey || event.metaKey || event.ctrlKey || event.repeat) return
      if (event.key === 'F2') {
        event.preventDefault()
        togglePause()
      } else if (event.key === ' ' && !snapshot.paused && snapshot.state === 'PLAYING' &&
        !(event.target instanceof HTMLElement && event.target.closest('button,input,select,textarea,[contenteditable]'))) {
        event.preventDefault()
        replaySpeech(event.shiftKey)
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  })

  return <div className="game-page page-shell">
    <header className="topbar game-topbar">
      <button className="back-button" onClick={onHome}><ArrowLeft size={18} /> Thoát game</button>
      <span className="brand-mini"><BrandMark /> WORD CASTLE</span>
      <h1>{set.name}</h1>
    </header>
    <div className={expanded ? 'game-frame expanded' : 'game-frame'} ref={frameRef}>
      <div className="game-hud">
        <div className="hud-score"><small>ĐIỂM SỐ</small><strong>{snapshot.score.toLocaleString('vi-VN')}</strong></div>
        <div className="hud-progress"><small>TIẾN ĐỘ</small><strong>{Math.min(snapshot.wordNumber, snapshot.total)} <span>/ {snapshot.total} từ</span></strong></div>
        <div className="hud-lives"><small>MẠNG CÒN LẠI</small><div>{Array.from({ length: GAME_CONFIG.startingLives }, (_, i) => <Heart key={i} size={25} fill={i < snapshot.lives ? '#ff7487' : '#68738a'} color={i < snapshot.lives ? '#ff7487' : '#68738a'} />)}</div></div>
        <div className="hud-voice"><small>GIỌNG ĐỌC</small><div className="hud-voice-options"><div className="accent-switch" role="group" aria-label="Chọn giọng Anh Anh hoặc Anh Mỹ"><button className={accent === 'en-GB' ? 'active' : ''} aria-pressed={accent === 'en-GB'} onClick={() => changeAccent('en-GB')}>🇬🇧 UK</button><button className={accent === 'en-US' ? 'active' : ''} aria-pressed={accent === 'en-US'} onClick={() => changeAccent('en-US')}>🇺🇸 US</button></div><label className="voice-picker"><span className="sr-only">Giọng dự phòng</span><select aria-label="Chọn giọng dự phòng" value={voiceURI} onChange={event => changeVoice(event.target.value)} disabled={voices.length === 0}><option value="">Giọng đề xuất</option>{voices.map(voice => <option key={voice.voiceURI} value={voice.voiceURI}>{voice.name} · {voice.lang}</option>)}</select></label></div></div>
        <div className="hud-speed"><label htmlFor="fall-speed">TỐC ĐỘ BAY <b>{speed < 16 ? 'Chậm' : speed > 28 ? 'Nhanh' : 'Vừa'}</b></label><input id="fall-speed" type="range" min={FALL_SPEED.min} max={FALL_SPEED.max} step={FALL_SPEED.step} value={speed} onChange={event => changeSpeed(Number(event.target.value))} aria-label="Tốc độ bay" /><label htmlFor="game-volume" className="volume-label">ÂM LƯỢNG <b>{volume}%</b></label><input id="game-volume" type="range" min="0" max="100" step="5" value={volume} onChange={event => changeVolume(Number(event.target.value))} aria-label="Âm lượng" /></div>
        <div className="hud-actions"><button type="button" className="hud-icon-button" onClick={togglePause} disabled={!snapshot.started || ended} aria-label={snapshot.paused ? 'Resume' : 'Pause'} title={snapshot.paused ? 'Resume' : 'Pause'}>{snapshot.paused ? <Play size={19} /> : <Pause size={19} />}</button><button type="button" className="hud-icon-button" onClick={toggleSounds} aria-label={muted ? 'Bật hiệu ứng âm thanh' : 'Tắt hiệu ứng âm thanh'} title={muted ? 'Bật hiệu ứng âm thanh' : 'Tắt hiệu ứng âm thanh'}>{muted ? <VolumeX size={19} /> : <Volume2 size={19} />}</button><button type="button" className="hud-icon-button" onClick={toggleShake} aria-pressed={shakeEnabled} aria-label="Rung màn hình" title={shakeEnabled ? 'Tắt rung màn hình' : 'Bật rung màn hình'}>{shakeEnabled ? <Vibrate size={19}/> : <VibrateOff size={19}/>}</button><button type="button" className="hud-icon-button" onClick={toggleFullscreen} aria-label={fullscreen || expanded ? 'Thu nhỏ màn hình gameplay' : 'Phóng to màn hình gameplay'} title={fullscreen || expanded ? 'Thu nhỏ màn hình gameplay' : 'Phóng to màn hình gameplay'}>{fullscreen || expanded ? <Minimize size={19} /> : <Expand size={19} />}</button></div>
      </div>
      <div className="mission-track" aria-label={`Đã xử lý ${snapshot.destroyed + snapshot.missed} trên ${snapshot.total} từ`}><span style={{ width: `${snapshot.total ? (snapshot.destroyed + snapshot.missed) / snapshot.total * 100 : 0}%` }} /></div>
      {snapshot.combo > 1 && <div className="combo-indicator" role="status">Combo x{snapshot.combo}</div>}
      <div className="canvas-wrap"><div className="canvas-stage">
        {(graphics === 'loading' || graphics === '3d') &&
          <SceneViewport mapId={mapId} shakeEnabled={shakeEnabled} theme={theme} connect={connect} onFailure={handleSceneFailure} />}
        {snapshot.paused && graphics === '3d' && <div className="center-overlay pause-overlay"><h2>Đã tạm dừng</h2><button className="button button-primary" onClick={togglePause}><Play size={18} /> Resume</button></div>}
        {graphics === 'failed' && <div className="center-overlay pause-overlay" role="alert">
          <h2>Không thể mở cảnh 3D</h2>
          <span>Game cần WebGL 2. Hãy kiểm tra tăng tốc đồ họa của trình duyệt.</span>
          <button className="button button-primary" onClick={() => setGraphics('loading')}>Tải lại cảnh 3D</button>
        </div>}
        {snapshot.started && graphics === 'loading' && <div className="center-overlay pause-overlay">Đang tải lại cảnh 3D…</div>}
        {graphics !== 'failed' && snapshot.state === 'READY' && (snapshot.started
          ? <div className="center-overlay countdown-overlay"><span>SẴN SÀNG CHƯA?</span><strong key={snapshot.countdown} className={snapshot.countdown === 'GO!' ? 'go' : ''}>{snapshot.countdown}</strong><small>Chuẩn bị nghe từ đầu tiên</small></div>
          : <div className="center-overlay start-overlay">
          <div className="castle-setup">
            <span className="eyebrow" role="status">{graphics === 'loading' ? 'Đang dựng lâu đài 3D…' : maps[mapId]+'  ·  3D'}</span>
            <h2>Bảo vệ lâu đài!</h2>
            <p>Gõ đúng cả từ để hạ rồng. Mỗi lần thành bị phá, bạn mất 1 mạng. Hết bộ từ mà còn ít nhất 1 trong 3 mạng là thắng.</p>
            <div className="game-setup">
              <div role="group" aria-label="Chọn bản đồ">
                <strong>BẢN ĐỒ</strong>
                <div>{(Object.keys(maps) as MapId[]).map(id=>
                  <button type="button" key={id} className={mapId===id?'active':''} aria-pressed={mapId===id}
                    onClick={()=>{setMapId(id);saveMap(id)}}>{maps[id]}</button>)}</div>
              </div>
            <div role="group" aria-label="Chế độ luyện tập"><strong>CHẾ ĐỘ LUYỆN</strong><div>{forcedWords ? <span>Ôn lại từ sai · {selectedWords.length} từ</span> : ([['all', 'Tất cả từ'], ['weak', 'Từ yếu'], ['review', 'Ôn lại']] as const).map(([value, label]) => <button type="button" key={value} className={mode === value ? 'active' : ''} aria-pressed={mode === value} onClick={() => setMode(value)}>{label}</button>)}</div></div><div role="group" aria-label="Độ khó"><strong>ĐỘ KHÓ</strong><div>{([['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard'], ['custom', 'Custom']] as const).map(([value, label]) => <button type="button" key={value} className={difficulty === value ? 'active' : ''} aria-pressed={difficulty === value} onClick={() => changeDifficulty(value)}>{label}</button>)}</div></div></div><div className="start-actions"><button className="button button-primary button-large" disabled={graphics === 'loading'} onClick={beginGame}><Volume2 size={20} /> {speechAvailable ? 'Bật âm thanh & bắt đầu' : 'Bắt đầu không có âm thanh'}</button><button className="button button-ghost preview-voice" onClick={() => speechService.preview()} disabled={!speechAvailable}><Volume1 size={18} /> Nghe thử từ “hello”</button></div>
            <small className="castle-voice">Giọng dự phòng · {activeVoice?.name ?? 'Mặc định trên máy'}</small>
          </div></div>)}
        {snapshot.state === 'PLAYING' && <div className="cannon-audio-controls"><button className="listen-button" onClick={() => replaySpeech()} disabled={!speechAvailable || snapshot.paused}><Volume2 size={18} /> Nghe lại</button><button className="listen-button listen-slow" onClick={() => replaySpeech(true)} disabled={!speechAvailable || snapshot.paused}><Volume1 size={18} /> Nghe chậm</button></div>}
        {(snapshot.state === 'WORD_REVEALED' || snapshot.state === 'WORD_DESTROYED' || snapshot.state === 'WALL_HIT') && snapshot.activeWord && <div className={`translation-toast ${snapshot.state === 'WORD_DESTROYED' ? 'bursting' : ''} ${snapshot.state === 'WALL_HIT' ? 'missed' : ''}`} role="status"><small>{snapshot.state === 'WALL_HIT' ? 'BỎ LỠ · TỪ CẦN ĐIỀN' : snapshot.state === 'WORD_REVEALED' ? 'CHÍNH XÁC! TỪ VỪA NGHE LÀ' : 'ĐÃ HẠ RỒNG'}</small><strong>{snapshot.activeWord.word.toUpperCase()}</strong><span>{snapshot.activeWord.meaning}</span></div>}
        {ended && <div className="center-overlay end-overlay"><div className="result-card"><span className="result-sparkle">{snapshot.state === 'VICTORY' ? '✦ ✨ ✦' : '✦ ✦ ✦'}</span><span className="eyebrow">{snapshot.state === 'VICTORY' ? (snapshot.missed ? 'THÀNH VẪN ĐỨNG VỮNG' : 'XUẤT SẮC!') : 'HÀNH TRÌNH KẾT THÚC'}</span><h2 className={`result-announcement ${snapshot.state === 'VICTORY' ? 'win' : 'lose'}`}>{snapshot.state === 'VICTORY' ? 'VICTORY' : 'DEFEAT'}</h2><p>{snapshot.state === 'VICTORY' ? `Bạn đã bảo vệ lâu đài với ${snapshot.lives}/${GAME_CONFIG.startingLives} mạng còn lại.` : 'Bạn đã hết mạng. Hãy thử lại nhé!'}</p>{snapshot.wordResults.at(-1)?.outcome === 'missed' && snapshot.activeWord && <div className="missed-answer">Từ vừa bỏ lỡ: <strong>{snapshot.activeWord.word.toUpperCase()}</strong><span>{snapshot.activeWord.meaning}</span></div>}<div className="result-stats"><div><strong>{snapshot.score}</strong><span>ĐIỂM</span></div><div><strong>{snapshot.destroyed}</strong><span>RỒNG ĐÃ HẠ</span></div><div><strong>{snapshot.missed}</strong><span>BỎ LỠ</span></div><div><strong>{accuracy}%</strong><span>CHÍNH XÁC</span></div></div>{snapshot.state === 'VICTORY' && <div className="result-time">Thời gian: {Math.round(snapshot.elapsed)} giây</div>}<div className="word-review"><h3>Kết quả từng từ</h3>{snapshot.wordResults.map(result => <div className="word-review-row" key={result.wordId}><strong>{result.word.toUpperCase()}</strong><span>{result.outcome === 'perfect' ? '✓ Perfect' : result.outcome === 'missed' ? '✗ Missed' : `✓ Completed · ${result.wrongLetters} chữ sai`}</span><small>{result.outcome === 'missed' ? `${result.wrongLetters} chữ sai` : `${Math.round(result.correctLetters / (result.correctLetters + result.wrongLetters) * 100)}% chính xác`}</small></div>)}</div><div className="result-actions"><button className="button button-primary" onClick={onReplay}><RotateCcw size={18} /> Chơi lại</button>{reviewIds.length > 0 && <button className="button button-teal" onClick={() => onReview(reviewIds)}>Ôn lại từ sai</button>}<button className="button button-ghost" onClick={onHome}><Home size={18} /> Trang chủ</button></div></div></div>}
      </div>
      </div>
      <div className="game-controls">
        <label className="quality-picker">Đồ họa
          <select aria-label="Chất lượng đồ họa" value={quality} onChange={event=>{
            const mode=event.target.value as QualityMode
            qualityRef.current=mode
            setQuality(mode)
            saveQuality(mode)
            event.currentTarget.blur()
          }}>
            {Object.entries(modes).map(([id,name])=><option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <span><kbd>A–Z</kbd> {snapshot.bufferedKeys ? snapshot.bufferedKeys + ' chữ đang chờ' : 'Gõ từ'}</span>
        <span><kbd>Space</kbd> Nghe lại</span>
        <span><kbd>Shift + Space</kbd> Nghe chậm</span>
        <span><kbd>F2</kbd> Tạm dừng / Tiếp tục</span>
        <a href={recording?.pageURL ?? 'https://en.wiktionary.org/wiki/Wiktionary:Audio'} target="_blank" rel="noreferrer">Nguồn ghi âm ↗</a>
      </div>
    </div>
    {progressError && <div className="storage-error" role="alert">{progressError}</div>}

  </div>
}

export default function GamePage(props: Props) {
  const [attempt, setAttempt] = useState(0)
  const [reviewWords, setReviewWords] = useState<VocabularyItem[] | null>(null)
  return <GameSession key={`${props.set.id}-${attempt}`} {...props} forcedWords={reviewWords}
    onReplay={() => { setReviewWords(null); setAttempt(value => value + 1) }}
    onReview={ids => {
      setReviewWords(props.set.words.filter(word => ids.includes(word.id)))
      setAttempt(value => value + 1)
    }} />
}

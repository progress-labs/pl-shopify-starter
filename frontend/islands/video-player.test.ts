import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import './video-player'

let reducedMotion = false
let playSpy: ReturnType<typeof vi.fn>
let pauseSpy: ReturnType<typeof vi.fn>
const mediaListeners: Array<(e: { matches: boolean }) => void> = []

let scrollTo: (visible: boolean) => void

function mount({ autoplay = true, mute = true, start = false } = {}) {
  document.body.innerHTML = `
    <video-player data-state="paused" data-started="false" data-muted="true" ${autoplay ? 'data-autoplay' : ''}>
      <video muted loop playsinline></video>
      ${start ? '<button data-start aria-label="Play video"></button>' : ''}
      <button data-play aria-label="Play video" data-label-play="Play video" data-label-pause="Pause video"></button>
      ${mute ? '<button data-mute aria-label="Unmute video" data-label-mute="Mute video" data-label-unmute="Unmute video"></button>' : ''}
    </video-player>`
  const player = document.querySelector('video-player') as HTMLElement
  const video = player.querySelector('video') as HTMLVideoElement
  const play = player.querySelector('[data-play]') as HTMLButtonElement
  const muteBtn = player.querySelector<HTMLButtonElement>('[data-mute]')
  // jsdom doesn't reflect the muted attribute to the property.
  video.muted = true
  const startBtn = player.querySelector<HTMLButtonElement>('[data-start]')
  return { player, video, play, muteBtn, startBtn }
}

describe('video-player', () => {
  beforeEach(() => {
    reducedMotion = false
    mediaListeners.length = 0
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: reducedMotion,
      media: query,
      addEventListener: (_: string, cb: (e: { matches: boolean }) => void) =>
        mediaListeners.push(cb)
    }))
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(
          callback: (entries: { isIntersecting: boolean }[]) => void
        ) {
          scrollTo = (isIntersecting) => callback([{ isIntersecting }])
        }
        observe() {}
        disconnect() {}
      }
    )
    let paused = true
    vi.spyOn(HTMLMediaElement.prototype, 'paused', 'get').mockImplementation(
      () => paused
    )
    playSpy = vi
      .spyOn(HTMLMediaElement.prototype, 'play')
      .mockImplementation(function (this: HTMLMediaElement) {
        paused = false
        this.dispatchEvent(new Event('play'))
        return Promise.resolve()
      })
    pauseSpy = vi
      .spyOn(HTMLMediaElement.prototype, 'pause')
      .mockImplementation(function (this: HTMLMediaElement) {
        paused = true
        this.dispatchEvent(new Event('pause'))
      })
  })

  afterEach(() => {
    document.body.innerHTML = ''
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('starts playing on connect and labels the button Pause', () => {
    const { player, play } = mount()
    expect(playSpy).toHaveBeenCalledTimes(1)
    expect(player.dataset.state).toBe('playing')
    expect(play.getAttribute('aria-label')).toBe('Pause video')
  })

  it('pauses while scrolled away and resumes on return', () => {
    const { player } = mount()
    scrollTo(false)
    expect(player.dataset.state).toBe('paused')
    scrollTo(true)
    expect(player.dataset.state).toBe('playing')
  })

  it('stays paused on return when the visitor paused it', () => {
    const { player, play } = mount()
    play.click()
    scrollTo(false)
    scrollTo(true)
    expect(player.dataset.state).toBe('paused')
  })

  it('keeps a video with sound playing when scrolled away', () => {
    const { player, video } = mount()
    video.muted = false
    scrollTo(false)
    expect(player.dataset.state).toBe('playing')
  })

  it('stays paused when the visitor prefers reduced motion', () => {
    reducedMotion = true
    const { player, play } = mount()
    expect(playSpy).not.toHaveBeenCalled()
    expect(player.dataset.state).toBe('paused')
    expect(play.getAttribute('aria-label')).toBe('Play video')
  })

  it('pauses when reduced motion turns on later', () => {
    const { player } = mount()
    mediaListeners.forEach((cb) => cb({ matches: true }))
    expect(player.dataset.state).toBe('paused')
  })

  it('does not start without data-autoplay', () => {
    mount({ autoplay: false })
    expect(playSpy).not.toHaveBeenCalled()
  })

  it('toggles play and mute from the buttons', () => {
    const { player, video, play, muteBtn } = mount()
    play.click()
    expect(player.dataset.state).toBe('paused')

    muteBtn?.click()
    video.dispatchEvent(new Event('volumechange'))
    expect(player.dataset.muted).toBe('false')
    expect(muteBtn?.getAttribute('aria-label')).toBe('Mute video')
  })

  it('works with only a pause button', () => {
    const { player, play } = mount({ mute: false })
    play.click()
    expect(player.dataset.state).toBe('paused')
  })

  it('toggles with Space and M on the player, not on a focused button', () => {
    const { player, video, play } = mount()
    player.dispatchEvent(
      new KeyboardEvent('keydown', { code: 'Space', bubbles: true })
    )
    expect(player.dataset.state).toBe('paused')

    play.dispatchEvent(
      new KeyboardEvent('keydown', { code: 'Space', bubbles: true })
    )
    expect(player.dataset.state).toBe('paused')

    player.dispatchEvent(
      new KeyboardEvent('keydown', { code: 'KeyM', bubbles: true })
    )
    expect(video.muted).toBe(false)
  })

  it('removes its listeners when disconnected', () => {
    const { player, play } = mount()
    player.remove()
    play.click()
    expect(pauseSpy).not.toHaveBeenCalled()
  })

  it('shows the picture until the video has a frame', () => {
    const { player, video } = mount()
    expect(player.dataset.started).toBe('false')
    video.dispatchEvent(new Event('playing'))
    expect(player.dataset.started).toBe('true')
  })

  describe('play on click', () => {
    it('waits for the start button, then hands focus to the controls', () => {
      const { player, video, play, startBtn } = mount({
        autoplay: false,
        start: true
      })
      expect(playSpy).not.toHaveBeenCalled()

      startBtn!.focus()
      startBtn!.click()
      expect(playSpy).toHaveBeenCalledTimes(1)
      expect(player.hasAttribute('data-loading')).toBe(true)

      video.dispatchEvent(new Event('playing'))
      expect(player.hasAttribute('data-loading')).toBe(false)
      expect(document.activeElement).toBe(play)
    })

    it('returns to the picture and the start button when it ends', () => {
      const { player, video, play, startBtn } = mount({
        autoplay: false,
        start: true
      })
      startBtn!.click()
      video.dispatchEvent(new Event('playing'))
      play.focus()

      video.dispatchEvent(new Event('ended'))
      expect(player.dataset.started).toBe('false')
      expect(document.activeElement).toBe(startBtn)
    })

    it('leaves focus alone when it is elsewhere on the page', () => {
      const { video } = mount({ autoplay: false, start: true })
      video.dispatchEvent(new Event('playing'))
      expect(document.activeElement).toBe(document.body)
    })

    it('clears the loading state when the video cannot play', async () => {
      const { player, startBtn } = mount({ autoplay: false, start: true })
      playSpy.mockRejectedValueOnce(new Error('NotSupportedError'))
      startBtn!.click()
      await vi.waitFor(() =>
        expect(player.hasAttribute('data-loading')).toBe(false)
      )
    })
  })
})

/**
 * Expected DOM (rendered by snippets/video-player.liquid):
 *   <video-player client:visible data-state="paused" data-started="false" data-muted="true" data-autoplay>
 *     <video muted loop playsinline preload="none">…</video>
 *     <img>                                        (shown until data-started is "true")
 *     <button data-start>…</button>                (optional: large play button over the picture)
 *     <button data-play data-label-play="Play video" data-label-pause="Pause video">…</button>
 *     <button data-mute data-label-mute="Mute video" data-label-unmute="Unmute video">…</button>  (optional)
 *   </video-player>
 *
 * Starts playback itself when it hydrates if `data-autoplay` is set, unless
 * the visitor prefers reduced motion; turning that preference on later
 * pauses the video. Without `data-autoplay` nothing downloads until the
 * visitor presses play, and the picture returns when the video ends.
 *
 * A muted video pauses once it has scrolled away and picks up again when it
 * comes back, unless the visitor paused it. One playing with sound carries on.
 *
 * Reflects state to `data-state`, `data-muted`, `data-started` (the video has
 * a frame to show) and `data-loading` (play was pressed, no frame yet) for
 * styling, and swaps each button's aria-label to say what it will do.
 * Space toggles play, M toggles mute.
 *
 * Events consumed: (none)
 * Events dispatched: (none)
 */
import { must } from '@/lib/dom'

/** Matches the margin revive uses for `client:visible`, so a video that has
 *  just hydrated isn't paused before it's seen. */
const NEARBY = '200px 0px'

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

export class VideoPlayer extends window.HTMLElement {
  #cleanup?: () => void

  connectedCallback() {
    const video = must<HTMLVideoElement>(this, 'video')
    const playBtn = must<HTMLButtonElement>(this, '[data-play]')
    const muteBtn = this.querySelector<HTMLButtonElement>('[data-mute]')
    const startBtn = this.querySelector<HTMLButtonElement>('[data-start]')

    const controller = new AbortController()
    const { signal } = controller

    const sync = () => {
      this.dataset.state = video.paused ? 'paused' : 'playing'
      this.dataset.muted = String(video.muted)
      const playLabel = video.paused
        ? playBtn.dataset.labelPlay
        : playBtn.dataset.labelPause
      if (playLabel) playBtn.setAttribute('aria-label', playLabel)
      const muteLabel = video.muted
        ? muteBtn?.dataset.labelUnmute
        : muteBtn?.dataset.labelMute
      if (muteBtn && muteLabel) muteBtn.setAttribute('aria-label', muteLabel)
    }

    const play = () => {
      // Autoplay can be refused (data saver, low power); stay paused then.
      video.play().catch(() => this.toggleAttribute('data-loading', false))
    }
    // Swap between the picture and the video. The start button and the
    // controls take turns, so hand focus to the one that is now showing.
    const setStarted = (started: boolean) => {
      const hadFocus = this.contains(document.activeElement)
      this.dataset.started = String(started)
      this.toggleAttribute('data-loading', false)
      if (startBtn && hadFocus) (started ? playBtn : startBtn).focus()
    }
    const togglePlay = () => (video.paused ? play() : video.pause())
    const toggleMute = () => (video.muted = !video.muted)

    for (const type of ['play', 'pause', 'volumechange']) {
      video.addEventListener(type, sync, { signal })
    }
    video.addEventListener(
      'playing',
      () => {
        if (this.dataset.started !== 'true') setStarted(true)
      },
      { signal }
    )
    video.addEventListener('ended', () => setStarted(false), { signal })
    startBtn?.addEventListener(
      'click',
      () => {
        this.toggleAttribute('data-loading', true)
        play()
      },
      { signal }
    )
    playBtn.addEventListener('click', togglePlay, { signal })
    muteBtn?.addEventListener('click', toggleMute, { signal })

    this.addEventListener(
      'keydown',
      (e: KeyboardEvent) => {
        if ((e.target as HTMLElement).closest('input, textarea, select')) return
        if (e.code === 'Space') {
          // A focused button already toggles on Space.
          if ((e.target as HTMLElement).closest('button')) return
          e.preventDefault()
          togglePlay()
        } else if (e.code === 'KeyM') {
          toggleMute()
        }
      },
      { signal }
    )

    const reducedMotion = window.matchMedia(REDUCED_MOTION)
    reducedMotion.addEventListener(
      'change',
      (e) => {
        if (e.matches) video.pause()
      },
      { signal }
    )

    let pausedOffscreen = false
    const observer = new window.IntersectionObserver(
      (entries) => {
        if (!entries[entries.length - 1].isIntersecting) {
          if (video.paused || !video.muted) return
          pausedOffscreen = true
          video.pause()
        } else if (pausedOffscreen) {
          pausedOffscreen = false
          if (!reducedMotion.matches) play()
        }
      },
      { rootMargin: NEARBY }
    )
    observer.observe(this)

    sync()
    if ('autoplay' in this.dataset && !reducedMotion.matches) play()

    this.#cleanup = () => {
      controller.abort()
      observer.disconnect()
    }
  }

  disconnectedCallback() {
    this.#cleanup?.()
    this.#cleanup = undefined
  }
}

window.customElements.define('video-player', VideoPlayer)

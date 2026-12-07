import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { LESSONS, getLesson } from './lessons'
import { setSound, audioHush } from './audio'
import { BIKES } from './garage/bikes'

export const ZOOM_MIN = 0.45
export const ZOOM_MAX = 3

const defaultControls = () =>
  Object.fromEntries(
    LESSONS.map((l) => [
      l.id,
      Object.fromEntries(l.controls.filter((c) => c.type !== 'button').map((c) => [c.id, c.default])),
    ]),
  )

const ELEV = Math.atan(1 / Math.SQRT2)

const lessonView = (id) => {
  const cam = getLesson(id).camera
  return { x: cam.x ?? 0, z: cam.z ?? 0, angle: Math.PI / 4, zoom: cam.zoom ?? 1 }
}

export const GARAGE_CAM = { y: 1.3, zoom: 1.55, x: 0, z: 0.1, focus: 1.2 }
const garageView = () => ({ x: GARAGE_CAM.x, z: GARAGE_CAM.z, angle: Math.PI / 4, zoom: GARAGE_CAM.zoom })

/** Camera settings for whatever is on stage (a lesson or the garage). */
export const stageCamera = (s) => (s.page === 'garage' ? GARAGE_CAM : getLesson(s.lessonId).camera)
const homeView = (s) => (s.page === 'garage' ? garageView() : lessonView(s.lessonId))
/** Key under which explored parts are recorded. */
export const exploreKey = (s) => (s.page === 'garage' ? `garage:${s.bikeId}` : s.lessonId)
const isBike = (id) => BIKES.some((b) => b.id === id)

const sameView = (a, b) =>
  Math.abs(a.x - b.x) < 1e-3 && Math.abs(a.z - b.z) < 1e-3 && Math.abs(a.angle - b.angle) < 1e-3 && Math.abs(a.zoom - b.zoom) < 1e-3

let toastTimer

export const useStore = create(
  persist(
    (set, get) => ({
      lessonId: LESSONS[0].id,
      page: 'lessons',
      bikeId: BIKES[0].id,
      seenBikes: [],
      garageTab: 'overview',
      garageRide: true,
      showRider: true,
      compareId: 'sport',
      quiz: null, // { step, answers } while the quiz is open
      group: 'all',
      tab: 'overview',
      selectedPart: null,
      hoveredPart: null,
      showLabels: true,
      autoFocus: true,
      sound: false,
      toast: null,
      panelOpen: false,
      controls: defaultControls(),
      explored: {},

      view: lessonView(LESSONS[0].id),
      past: [],
      future: [],
      viewRev: 0,
      cameraAngle: Math.PI / 4,

      setLesson: (id) => {
        if (id === get().lessonId && get().page === 'lessons') return
        set({ lessonId: id, page: 'lessons', selectedPart: null, hoveredPart: null })
        audioHush()
        get().setView(lessonView(id))
      },
      setPage: (page) => {
        if (page === get().page) return
        set({ page, selectedPart: null, hoveredPart: null, quiz: null })
        if (page === 'garage') get().markSeen(get().bikeId)
        audioHush()
        get().setView(homeView(get()))
      },
      markSeen: (id) => {
        const seen = get().seenBikes
        if (!seen.includes(id)) set({ seenBikes: [...seen, id] })
      },
      setBike: (id) => {
        if (!isBike(id)) return
        if (get().page !== 'garage') get().setPage('garage')
        if (id === get().bikeId) return
        set({ bikeId: id, selectedPart: null, hoveredPart: null })
        get().markSeen(id)
        if (get().compareId === id) set({ compareId: BIKES.find((b) => b.id !== id).id })
      },
      stepBike: (dir) => {
        const i = BIKES.findIndex((b) => b.id === get().bikeId)
        get().setBike(BIKES[(i + dir + BIKES.length) % BIKES.length].id)
      },
      setGarageTab: (garageTab) => set({ garageTab }),
      toggleRide: () => set({ garageRide: !get().garageRide }),
      toggleRider: () => set({ showRider: !get().showRider, selectedPart: null }),
      setCompare: (compareId) => set({ compareId }),
      setQuiz: (quiz) => set({ quiz, panelOpen: quiz ? true : get().panelOpen }),
      stepLesson: (dir) => {
        const { lessonId, group } = get()
        const list = group === 'all' ? LESSONS : LESSONS.filter((l) => l.group === group)
        const i = list.findIndex((l) => l.id === lessonId)
        const next = list[(Math.max(i, 0) + dir + list.length) % list.length]
        if (next) get().setLesson(next.id)
      },
      setGroup: (group) => {
        set({ group })
        const lesson = getLesson(get().lessonId)
        if (group !== 'all' && lesson.group !== group) {
          const first = LESSONS.find((l) => l.group === group)
          if (first) get().setLesson(first.id)
        }
      },
      setTab: (tab) => set({ tab }),
      setHovered: (hoveredPart) => {
        if (get().hoveredPart !== hoveredPart) set({ hoveredPart })
      },
      selectPart: (part) => {
        if (!part) return set({ selectedPart: null })
        const { explored, tab, garageTab, page } = get()
        const key = exploreKey(get())
        const list = explored[key] || []
        set({
          selectedPart: part,
          explored: list.includes(part) ? explored : { ...explored, [key]: [...list, part] },
          ...(page === 'garage'
            ? { garageTab: garageTab === 'diagram' ? 'diagram' : 'features', quiz: null }
            : { tab: tab === 'diagram' ? 'diagram' : 'components' }),
          panelOpen: true,
        })
      },
      setControl: (id, value) => {
        const { lessonId, controls } = get()
        set({ controls: { ...controls, [lessonId]: { ...controls[lessonId], [id]: value } } })
      },
      toggleLabels: () => set({ showLabels: !get().showLabels }),
      toggleAutoFocus: () => set({ autoFocus: !get().autoFocus }),
      toggleSound: () => {
        const sound = !get().sound
        setSound(sound)
        set({ sound })
      },
      showToast: (text) => {
        set({ toast: { text, id: Date.now() } })
        clearTimeout(toastTimer)
        toastTimer = setTimeout(() => set({ toast: null }), 2200)
      },
      /** Ease the camera so a world point sits in the middle of the free view, zooming in a little. */
      focusPoint: (p) => {
        const { view } = get()
        const cam = stageCamera(get())
        const a = view.angle
        const d = [Math.sin(a) * Math.cos(ELEV), Math.sin(ELEV), Math.cos(a) * Math.cos(ELEV)]
        const t = (cam.y - p.y) / d[1]
        const zoom = Math.min(ZOOM_MAX, Math.max(view.zoom, (cam.zoom ?? 1) * (cam.focus ?? 1.55)))
        get().setView({ ...view, x: p.x + d[0] * t, z: p.z + d[2] * t, zoom })
      },
      setPanelOpen: (panelOpen) => set({ panelOpen }),
      resetProgress: () => set({ explored: {} }),

      // ── camera history
      commitView: (v) => {
        const { view, past } = get()
        if (sameView(v, view)) return
        set({ view: { ...v }, past: [...past, view].slice(-60), future: [] })
      },
      setView: (v) => {
        get().commitView(v)
        set({ viewRev: get().viewRev + 1 })
      },
      undoView: () => {
        const { past, view, future, viewRev } = get()
        if (!past.length) return
        set({ view: past[past.length - 1], past: past.slice(0, -1), future: [view, ...future], viewRev: viewRev + 1 })
      },
      redoView: () => {
        const { past, view, future, viewRev } = get()
        if (!future.length) return
        set({ view: future[0], future: future.slice(1), past: [...past, view], viewRev: viewRev + 1 })
      },
      zoomBy: (f) => {
        const v = get().view
        get().setView({ ...v, zoom: Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, v.zoom * f)) })
      },
      resetView: () => {
        // keep the number of whole turns so the camera takes the short way home
        const v = homeView(get())
        const a = get().view.angle
        const turns = Math.round((a - v.angle) / (Math.PI * 2))
        get().setView({ ...v, angle: v.angle + turns * Math.PI * 2 })
      },
    }),
    {
      name: 'throttle-to-tarmac',
      version: 1,
      partialize: (s) => ({
        explored: s.explored,
        lessonId: s.lessonId,
        showLabels: s.showLabels,
        autoFocus: s.autoFocus,
        sound: s.sound,
        page: s.page,
        bikeId: s.bikeId,
        seenBikes: s.seenBikes,
        showRider: s.showRider,
      }),
    },
  ),
)

// Restored page → start on its camera view.
useStore.setState({ view: homeView(useStore.getState()) })

// ── share links: #lesson=…&part=…&view=x,z,angle,zoom ─────────────────
const GARAGE_PARTS = ['rider', 'bars', 'engine', 'wheels', 'body', 'seat']
function readHash() {
  const h = new URLSearchParams(window.location.hash.slice(1))
  const id = h.get('lesson')
  const bike = h.get('garage')
  let patch
  const part = h.get('part')
  if (bike && isBike(bike)) {
    patch = { page: 'garage', bikeId: bike, selectedPart: GARAGE_PARTS.includes(part) ? part : null }
    const seen = useStore.getState().seenBikes
    if (!seen.includes(bike)) patch.seenBikes = [...seen, bike]
  } else if (id && LESSONS.some((l) => l.id === id)) {
    patch = { page: 'lessons', lessonId: id, selectedPart: null }
    if (part && getLesson(id).parts.some((p) => p.id === part)) patch.selectedPart = part
  } else return
  const v = (h.get('view') || '').split(',').map(Number)
  patch.view = v.length === 4 && v.every(Number.isFinite) ? { x: v[0], z: v[1], angle: v[2], zoom: v[3] } : homeView({ ...useStore.getState(), ...patch })
  useStore.setState((s) => ({ ...patch, viewRev: s.viewRev + 1, past: [], future: [] }))
}
readHash()
window.addEventListener('hashchange', () => {
  if (window.location.hash !== lastHash) readHash()
})

let lastHash = ''
let hashTimer
export function currentShareHash() {
  const { lessonId, selectedPart, view, page, bikeId } = useStore.getState()
  const p = new URLSearchParams(page === 'garage' ? { garage: bikeId } : { lesson: lessonId })
  if (selectedPart) p.set('part', selectedPart)
  p.set('view', [view.x, view.z, view.angle, view.zoom].map((n) => +n.toFixed(3)).join(','))
  return '#' + p.toString()
}
useStore.subscribe((s, prev) => {
  if (s.lessonId === prev.lessonId && s.selectedPart === prev.selectedPart && s.view === prev.view && s.page === prev.page && s.bikeId === prev.bikeId) return
  clearTimeout(hashTimer)
  hashTimer = setTimeout(() => {
    lastHash = currentShareHash()
    window.history.replaceState(null, '', lastHash)
  }, 250)
})

// Sound preference survives reloads, but audio may only start after a user gesture.
if (useStore.getState().sound) {
  const wake = () => {
    if (useStore.getState().sound) setSound(true)
    window.removeEventListener('pointerdown', wake)
    window.removeEventListener('keydown', wake)
  }
  window.addEventListener('pointerdown', wake)
  window.addEventListener('keydown', wake)
}

export const useLesson = () => getLesson(useStore((s) => s.lessonId))

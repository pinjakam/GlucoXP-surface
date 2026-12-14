import { useEffect, useState } from "react"
import SugarBlob from "../characters/SugarBlob"
import './OttoM1.css'

const INTRO_MS = 5100
const REDUCED_MS = 950



function lockPage() {
  const root = document.documentElement
  const body = document.body
  const app = document.querySelector(".app-container")
  const scrollY = window.scrollY

  root.classList.add("intro-lock")
  body.classList.add("intro-lock")
  body.style.position = "fixed"
  body.style.top = `-${scrollY}px`
  body.style.left = "0"
  body.style.right = "0"
  body.style.width = "100%"
  app?.setAttribute("inert", "")

  const blockGesture = (event: Event) => {
    event.preventDefault()
  }

  const blockKeys = (event: KeyboardEvent) => {
    if (
      event.key === " " ||
      event.key === "ArrowUp" ||
      event.key === "ArrowDown" ||
      event.key === "PageUp" ||
      event.key === "PageDown" ||
      event.key === "Home" ||
      event.key === "End"
    ) {
      event.preventDefault()
    }
  }

  window.addEventListener("wheel", blockGesture, { passive: false, capture: true })
  window.addEventListener("touchmove", blockGesture, { passive: false, capture: true })
  window.addEventListener("keydown", blockKeys, true)

  return () => {
    window.removeEventListener("wheel", blockGesture, { capture: true })
    window.removeEventListener("touchmove", blockGesture, { capture: true })
    window.removeEventListener("keydown", blockKeys, true)
    root.classList.remove("intro-lock")
    body.classList.remove("intro-lock")
    body.style.position = ""
    body.style.top = ""
    body.style.left = ""
    body.style.right = ""
    body.style.width = ""
    app?.removeAttribute("inert")
    window.scrollTo(0, scrollY)
  }
}

function IntroMark() {
  return (
    <div className="intro-mark">
            <span className="intro-glow" aria-hidden="true" />
      <span className="intro-mark-icon" aria-hidden="true">
        <span className="line-left" />
        <span className="line-center" />
        <span className="line-right" />
      </span>

      <div className="intro-brand" aria-hidden="true">
       
 <span className="letter1">G</span>
        <span className="letter2">l</span>
        <span className="letter3">u</span>
        <span className="letter4">c</span>
        <span className="letter5">o</span>
        <span className="letter6">X</span>
        <span className="letter7">P</span>

      </div>
    </div>
  )
}

export default function OttoM1() {
  const [active, setActive] = useState(true)

  useEffect(() => {
    if (!active) return

    const release = lockPage()
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const timer = window.setTimeout(() => setActive(false), reduced ? REDUCED_MS : INTRO_MS)

    return () => {
      window.clearTimeout(timer)
      release()
    }
  }, [active])

  if (!active) return null

  return (
    <section className="intro-body" role="presentation">
      <div className="intro-avatar">
        <SugarBlob className="sugar-blob-intro" />
      </div>
      <IntroMark />
    </section>
  )
}
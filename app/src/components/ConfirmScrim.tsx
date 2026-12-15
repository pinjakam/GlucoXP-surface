import { useRef, type ReactNode } from "react"
import { gsap, prefersReducedMotion, useGSAP } from "../lib/motion"

type Props = {
  onDismiss: () => void
  children: ReactNode
}

export default function ConfirmScrim({ onDismiss, children }: Props) {
  const ref = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const root = ref.current
    if (!root || prefersReducedMotion()) return
    const dialog = root.querySelector(".confirm-dialog")
    gsap.fromTo(root, { opacity: 0 }, { opacity: 1, duration: 0.22, ease: "power2.out" })
    if (dialog) {
      gsap.fromTo(
        dialog,
        { opacity: 0, y: 18, scale: 0.96 },
        { opacity: 1, y: 0, scale: 1, duration: 0.4, ease: "power3.out", clearProps: "transform,opacity" },
      )
    }
  }, { scope: ref })

  return (
    <div ref={ref} className="confirm-scrim" role="presentation" onClick={onDismiss}>
      {children}
    </div>
  )
}

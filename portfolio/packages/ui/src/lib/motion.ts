"use client"

import { useReducedMotion, type Transition, type Variants } from "motion/react"

export const overlayVariants: Variants = {
  open: { opacity: 1 },
  closed: { opacity: 0 },
}

export const popupVariants: Variants = {
  open: { opacity: 1, scale: 1 },
  closed: { opacity: 0, scale: 0.95 },
}

export const overlayTransition: Transition = { duration: 0.15, ease: "easeOut" }

export const popupTransition: Transition = {
  type: "spring",
  stiffness: 400,
  damping: 30,
}

const reducedPopupVariants: Variants = {
  open: { opacity: 1 },
  closed: { opacity: 0 },
}

const instantTransition: Transition = { duration: 0 }

const presets = {
  overlayVariants,
  popupVariants,
  overlayTransition,
  popupTransition,
}

const reducedPresets = {
  overlayVariants,
  popupVariants: reducedPopupVariants,
  overlayTransition: instantTransition,
  popupTransition: instantTransition,
}

export function useMotionPresets() {
  return useReducedMotion() ? reducedPresets : presets
}

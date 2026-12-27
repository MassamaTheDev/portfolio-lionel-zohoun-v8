import { useEffect, useState } from 'react'

type BatteryManager = EventTarget & { level: number; charging: boolean }

/** La batterie du visiteur. Seuls Chrome, Edge et leurs cousins la donnent : ailleurs, on n'affiche pas de faux chiffre. */
export function useBattery() {
  const [power, setPower] = useState<{ percent: number; charging: boolean } | null>(null)
  useEffect(() => {
    let battery: BatteryManager | undefined
    let gone = false
    const read = () => battery && setPower({ percent: Math.round(battery.level * 100), charging: battery.charging })
    const events = ['levelchange', 'chargingchange']
    const source = navigator as Navigator & { getBattery?: () => Promise<BatteryManager> }
    source.getBattery?.().then((found) => {
      if (gone) return
      battery = found
      read()
      events.forEach((name) => battery?.addEventListener(name, read))
    }).catch(() => {}) // Refusé par le navigateur : l'icône reste sans chiffre.
    return () => {
      gone = true
      events.forEach((name) => battery?.removeEventListener(name, read))
    }
  }, [])
  return power
}

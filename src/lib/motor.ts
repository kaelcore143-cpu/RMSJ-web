/** Modelo de primer orden de un motor con control PI de velocidad (rpm, segundos). */
export const MAX_RPM = 2400
const LOAD_RPM = 700
const TAU = 0.7
const KP = 0.0011
const KI = 0.0019

export interface Motor { rpm: number; integral: number; drive: number }
export const createMotor = (): Motor => ({ rpm: 0, integral: 0, drive: 0 })

export function stepMotor(m: Motor, setpoint: number, loaded: boolean, on: boolean, dt: number) {
  if (on) {
    const error = setpoint - m.rpm
    const raw = KP * error + m.integral
    m.drive = Math.min(1, Math.max(0, raw))
    // Anti-windup: no se integra mientras la salida esté saturada en esa dirección.
    if (raw === m.drive || Math.sign(error) !== Math.sign(raw - m.drive)) m.integral += KI * error * dt
  } else {
    m.drive = 0
    m.integral = 0
  }
  m.rpm = Math.max(0, m.rpm + ((m.drive * MAX_RPM - m.rpm - (loaded ? LOAD_RPM : 0)) / TAU) * dt)
}
